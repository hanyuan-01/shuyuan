param([switch]$SmokeTest, [string]$StoragePath)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
$node = (Get-Command node.exe -ErrorAction Stop).Source
$bridge = Join-Path $PSScriptRoot 'bridge.mjs'
$font = New-Object Drawing.Font('Microsoft YaHei UI', 10)
$readingFont = New-Object Drawing.Font('Microsoft YaHei UI', 13)
$paper = [Drawing.Color]::FromArgb(244,244,246)
$ink = [Drawing.Color]::FromArgb(25,25,25)
$state = @{ id = $null; loading = $false }
# 综合报告的阅读视图（分层排版）单独成文件，免得把 RTF 生成塞进主窗口脚本。
. (Join-Path $PSScriptRoot 'report-view.ps1')

function Invoke-Bridge($request) {
    $info = New-Object Diagnostics.ProcessStartInfo
    $info.FileName = $node
    $info.Arguments = '"' + $bridge + '"'
    if ($StoragePath) { $info.Arguments += ' "' + $StoragePath + '"' }
    $info.UseShellExecute = $false
    $info.CreateNoWindow = $true
    $info.RedirectStandardInput = $true
    $info.RedirectStandardOutput = $true
    $info.StandardOutputEncoding = [Text.Encoding]::UTF8
    $process = [Diagnostics.Process]::Start($info)
    try {
        $json = ConvertTo-Json -InputObject $request -Compress -Depth 12
        # Write UTF-8 directly so names and notes survive Windows PowerShell's console encoding.
        $bytes = [Text.Encoding]::UTF8.GetBytes($json)
        $stream = $process.StandardInput.BaseStream
        $stream.Write($bytes, 0, $bytes.Length)
        $stream.Flush()
        # Closing StreamWriter after writing its BaseStream can append its UTF-8
        # preamble on Windows PowerShell 5.1. Close the stream itself instead.
        $stream.Close()
        $response = $process.StandardOutput.ReadToEnd() | ConvertFrom-Json
        $process.WaitForExit()
        if (!$response.ok) { throw $response.error }
        return $response.value
    } finally { $process.Dispose() }
}

$form = New-Object Windows.Forms.Form
$form.Text = '枢元 · 个人排盘'
$form.ClientSize = New-Object Drawing.Size(1340, 835)
$form.MinimumSize = New-Object Drawing.Size(1016, 645)
$form.StartPosition = 'CenterScreen'
$form.BackColor = $paper
$form.ForeColor = $ink
$form.Font = $font

function Set-ReadingDialogSize($dialog, [int]$baseWidth = 920, [int]$baseHeight = 700) {
    $workArea = [Windows.Forms.Screen]::FromControl($form).WorkingArea
    $dialogWidth = [Math]::Min([Math]::Max($baseWidth,[int]($workArea.Width * 0.92)),[Math]::Max(720,$workArea.Width - 24))
    $dialogHeight = [Math]::Min([Math]::Max($baseHeight,[int]($workArea.Height * 0.92)),[Math]::Max(520,$workArea.Height - 60))
    $dialog.ClientSize = [Drawing.Size]::new($dialogWidth,$dialogHeight)
    $dialog.MinimumSize = [Drawing.Size]::new([Math]::Min(720,$dialogWidth),[Math]::Min(520,$dialogHeight))
    $dialog.MaximizeBox = $true
}

function Add-Control($type, $caption, $left, $top, $width, $height) {
    $control = New-Object ("Windows.Forms." + $type)
    $control.Text = $caption
    $control.SetBounds($left, $top, $width, $height)
    $form.Controls.Add($control)
    return $control
}

$heading = Add-Control Label '枢元' 28 20 180 46
$heading.Font = New-Object Drawing.Font('Microsoft YaHei UI', 25, [Drawing.FontStyle]::Bold)
$null = Add-Control Label '命盘档案' 30 92 180 24
$search = Add-Control TextBox '' 30 121 199 30
$search.AccessibleName = '查找命盘'
$history = Add-Control ListBox '' 30 165 199 531
$history.Anchor = 'Top,Bottom,Left'
$history.DisplayMember = 'name'
$new = Add-Control Button '新建命盘' 30 711 199 36
$new.Anchor = 'Bottom,Left'

$null = Add-Control Label '姓名或别名' 260 92 155 22
$null = Add-Control Label '性别' 734 92 75 22
$null = Add-Control Label '试算换日规则' 823 92 140 22
$name = Add-Control TextBox '' 260 119 155 28
function Add-Wheel($caption, $left, $width, $min, $max) {
    $null = Add-Control Label $caption $left 92 $width 22
    $control = Add-Control NumericUpDown '' $left 119 $width 28
    $control.AccessibleName = '出生' + $caption
    $control.Minimum = $min
    $control.Maximum = $max
    $control.TextAlign = 'Center'
    return $control
}
$birthYear = Add-Wheel '年' 426 63 1992 2099
$birthMonth = Add-Wheel '月' 495 42 1 12
$birthDay = Add-Wheel '日' 543 42 1 31
$birthHour = Add-Wheel '时' 591 42 0 23
$birthMinute = Add-Wheel '分' 639 42 0 59
$birthSecond = Add-Wheel '秒' 687 42 0 59
$useSeconds = Add-Control CheckBox '精确到秒' 823 149 140 21
$birthSecond.Enabled = $false
$calendarMode = Add-Control ComboBox '' 260 49 100 28
$calendarMode.DropDownStyle = 'DropDownList'
$calendarMode.Items.AddRange(@('公历','农历'))
$calendarMode.SelectedIndex = 0
$leapMonth = Add-Control CheckBox '闰月' 369 50 95 25
$leapMonth.Enabled = $false
$unknownTime = Add-Control CheckBox '时辰不详' 475 50 122 25
$unknownTime.Add_CheckedChanged({
    $birthHour.Enabled = !$unknownTime.Checked
    $birthMinute.Enabled = !$unknownTime.Checked
    $useSeconds.Enabled = !$unknownTime.Checked
    $birthSecond.Enabled = !$unknownTime.Checked -and $useSeconds.Checked
})
$solarToggle = Add-Control CheckBox '真太阳时' 605 50 91 25
$longitudeBox = Add-Control TextBox '' 702 48 88 27
$longitudeBox.AccessibleName = '东经度数'
$longitudeBox.Enabled = $false
$null = Add-Control Label '东经°' 797 52 55 24
$solarToggle.Add_CheckedChanged({ $longitudeBox.Enabled = $solarToggle.Checked })
$solarDisplay = Add-Control Label '' 475 79 485 20

function Set-DayLimit {
    $birthDay.Maximum = if ($calendarMode.SelectedIndex -eq 1) { 30 } else {
        [datetime]::DaysInMonth([int]$birthYear.Value, [int]$birthMonth.Value)
    }
}
$birthYear.Add_ValueChanged({ Set-DayLimit })
$birthMonth.Add_ValueChanged({ Set-DayLimit })
$calendarMode.Add_SelectedIndexChanged({
    $leapMonth.Enabled = $calendarMode.SelectedIndex -eq 1
    if (!$leapMonth.Enabled) { $leapMonth.Checked = $false }
    Set-DayLimit
})
$useSeconds.Add_CheckedChanged({ $birthSecond.Enabled = $useSeconds.Checked })

function Set-BirthFields($civilDate, [string]$clock) {
    $birthYear.Value = $civilDate.Year
    $birthMonth.Value = $civilDate.Month
    $birthDay.Value = $civilDate.Day
    $parts = $clock.Split(':')
    $birthHour.Value = [int]$parts[0]
    $birthMinute.Value = [int]$parts[1]
    $useSeconds.Checked = $parts.Length -eq 3
    $birthSecond.Value = if ($useSeconds.Checked) { [int]$parts[2] } else { 0 }
}
function Read-BirthFields {
    $civilDate = '{0:0000}-{1:00}-{2:00}' -f [int]$birthYear.Value,[int]$birthMonth.Value,[int]$birthDay.Value
    $clock = '{0:00}:{1:00}' -f [int]$birthHour.Value,[int]$birthMinute.Value
    if ($useSeconds.Checked) { $clock += ':{0:00}' -f [int]$birthSecond.Value }
    return @{
        date = $civilDate
        time = $clock
        calendar = @('gregorian','lunar')[$calendarMode.SelectedIndex]
        leapMonth = $leapMonth.Checked
    }
}
$sex = Add-Control ComboBox '' 734 119 74 28
$sex.DropDownStyle = 'DropDownList'
$sex.Items.AddRange(@('男','女'))
$rule = Add-Control ComboBox '' 823 119 140 28
$rule.DropDownStyle = 'DropDownList'
$rule.Items.AddRange(@('23:00 换日','00:00 换日'))
$calculate = Add-Control Button '排盘' 260 161 115 36
$save = Add-Control Button '保存命盘和笔记' 386 161 163 36
$example = Add-Control Button '载入案例 1' 560 161 126 36
$status = Add-Control Label '北京时间。可滚动或直接输入数字。' 260 208 706 27
$status.Anchor = 'Top,Left,Right'
$tabs = Add-Control TabControl '' 260 243 703 351
$tabs.Anchor = 'Top,Bottom,Left,Right'
function New-View($caption, [string[]]$columns) {
    $page = New-Object Windows.Forms.TabPage($caption)
    $page.BackColor = $paper
    $tabs.TabPages.Add($page)
    $grid = New-Object Windows.Forms.DataGridView
    $grid.Dock = 'Fill'
    $grid.AutoSizeColumnsMode = 'Fill'
    $grid.ReadOnly = $true
    $grid.MultiSelect = $false
    $grid.SelectionMode = 'FullRowSelect'
    $grid.RowHeadersVisible = $false
    $grid.AllowUserToAddRows = $false
    $grid.AllowUserToDeleteRows = $false
    $grid.AllowUserToOrderColumns = $false
    $grid.BackgroundColor = [Drawing.Color]::White
    $grid.BorderStyle = 'None'
    $grid.EnableHeadersVisualStyles = $false
    $grid.ColumnHeadersDefaultCellStyle.BackColor = [Drawing.Color]::FromArgb(250,250,250)
    $grid.ColumnHeadersDefaultCellStyle.ForeColor = [Drawing.Color]::FromArgb(128,128,128)
    $grid.ColumnHeadersDefaultCellStyle.Alignment = 'MiddleCenter'
    $grid.DefaultCellStyle.Alignment = 'MiddleCenter'
    $grid.DefaultCellStyle.SelectionBackColor = [Drawing.Color]::FromArgb(246,240,228)
    $grid.DefaultCellStyle.SelectionForeColor = $ink
    $grid.GridColor = [Drawing.Color]::FromArgb(233,233,233)
    $grid.CellBorderStyle = 'SingleHorizontal'
    $grid.AlternatingRowsDefaultCellStyle.BackColor = $paper
    $grid.RowTemplate.Height = 30
    foreach ($label in $columns) {
        $columnIndex = $grid.Columns.Add('col' + $grid.Columns.Count, $label)
        $grid.Columns[$columnIndex].SortMode = 'NotSortable'
    }
    $page.Controls.Add($grid)
    return ,$grid
}
$fourGrid = New-View '专业命盘' @('项目','年柱','月柱','日柱','时柱','流年','大运')
$fourGrid.Columns[5].DisplayIndex = 1
$fourGrid.Columns[6].DisplayIndex = 2
$fourGrid.Columns[5].Visible = $false
$fourGrid.Columns[6].Visible = $false
$termNotes = @{
    '主星' = '天干十神。日柱天干是日主；其他柱的天干与日主比较，按五行生克和阴阳分十神。'
    '藏干' = '一个地支中所藏的天干，常按本气、中气、余气排列。'
    '副星' = '各地支藏干相对于日主的十神，顺序与藏干一致。'
    '十二长生' = '以日干与该柱地支对照所得的阶段。可与月令、根气等线索合看。'
    '自坐' = '以该柱自己的天干对照本柱地支所得的十二长生阶段。'
    '空亡' = '六十甲子每一旬只有十个干支，未配到天干的两支称旬空。这里逐柱显示各自所属旬的空亡。'
    '纳音' = '六十甲子每对干支的传统五行分类。可点击纳音所在格查看本柱。'
}
$fourGrid.Add_CellMouseClick({
    param($sender,$event)
    if ($event.RowIndex -lt 0 -or $event.ColumnIndex -lt 0) { return }
    $row = $sender.Rows[$event.RowIndex]
    $nameOfTerm = [string]$row.Cells[0].Value
    if ($nameOfTerm -eq '神煞') {
        $columnLabel = $sender.Columns[$event.ColumnIndex].HeaderText
        $matchesForColumn = @($shenshaGrid.Rows | Where-Object {
            $event.ColumnIndex -eq 0 -or $_.Cells[1].Value -eq $columnLabel
        })
        if ($matchesForColumn.Count) {
            $selectedHit = 0
            if ($event.ColumnIndex -gt 0) {
                $lineHeight = [Windows.Forms.TextRenderer]::MeasureText('神煞',$sender.Font).Height
                $selectedHit = [Math]::Min($matchesForColumn.Count-1,[int][Math]::Floor([Math]::Max(0,$event.Y-3) / [Math]::Max(1,$lineHeight)))
            }
            Show-ShenshaNotes $matchesForColumn $selectedHit
        }
        return
    }
    if (!$termNotes.ContainsKey($nameOfTerm)) { return }
    $body = $termNotes[$nameOfTerm]
    if ($event.ColumnIndex -gt 0) {
        $label = $sender.Columns[$event.ColumnIndex].HeaderText
        $body += [Environment]::NewLine + $label + '：' + $row.Cells[$event.ColumnIndex].Value
    }
    [void][Windows.Forms.MessageBox]::Show($form,$body,$nameOfTerm)
})

$luckGrid = New-View '大运' @('起始虚岁','起始年','结束年','干支')
$yearGrid = New-View '流年与小运' @('公历年','立春后干支','小运')
$monthGrid = New-View '流月' @('交节','月干支','起始北京时间','与原局作用','触及')
$dayGrid = New-View '流日' @('公历日期','日干支','当日起始时间','截止北京时间','与原局作用','触及')
$hourGrid = New-View '流时' @('北京时间起','北京时间止','时干支','日干支','与原局作用','触及')
$infoGrid = New-View '基本信息' @('项目','内容')
$shenshaGrid = New-View '神煞试算' @('神煞','命中柱','条件','古籍出处')
$relationsGrid = New-View '干支关系' @('相遇类型','对应柱位','干支')
$studyGrid = New-View '月令与称骨' @('项目','内容')
$classicsGrid = New-View '古籍参考' @('书目','章节','查阅说明')
function Show-Reading($grid,$row) {
    if ($row -lt 0) { return }
    $entry = $grid.Rows[$row].Tag
    if ($entry) { [void][Windows.Forms.MessageBox]::Show($form,$entry.body,$entry.title) }
}
$studyGrid.Add_CellClick({param($sender,$event) Show-Reading $sender $event.RowIndex})
$classicsGrid.Add_CellClick({param($sender,$event) Show-Reading $sender $event.RowIndex})
$diagramPage = New-Object Windows.Forms.TabPage('四柱图示')
$diagramPage.BackColor = [Drawing.Color]::White
$tabs.TabPages.Add($diagramPage)
$diagramHeader = [Windows.Forms.FlowLayoutPanel]::new()
$diagramHeader.Dock = 'Top'
$diagramHeader.Height = 43
$diagramHeader.WrapContents = $false
$diagramHeader.BackColor = [Drawing.Color]::FromArgb(243,243,243)
$diagramButtons = @{}
foreach ($mode in @('干支','流通','宫位','六亲')) {
    $button = [Windows.Forms.Button]::new()
    $button.Text = $mode
    $button.Tag = $mode
    $button.Size = [Drawing.Size]::new(115,36)
    $button.FlatStyle = 'Flat'
    $button.FlatAppearance.BorderSize = 0
    $button.Add_Click({ param($sender,$event) Select-DiagramMode $sender.Tag })
    $diagramHeader.Controls.Add($button)
    $diagramButtons[$mode] = $button
}
$diagramPicker = [Windows.Forms.ComboBox]::new()
$diagramPicker.DropDownStyle = 'DropDownList'
$diagramPicker.Margin = [Windows.Forms.Padding]::new(12,8,4,0)
$diagramPicker.Width = 168
$diagramHeader.Controls.Add($diagramPicker)
$diagramDetail = [Windows.Forms.TextBox]::new()
$diagramDetail.Dock = 'Bottom'
$diagramDetail.Height = 73
$diagramDetail.Multiline = $true
$diagramDetail.ReadOnly = $true
$diagramDetail.ScrollBars = 'Vertical'
$diagramDetail.BackColor = [Drawing.Color]::White
$diagramDetail.AccessibleName = '图示说明和出处'
$diagramViewport = [Windows.Forms.Panel]::new()
$diagramViewport.Dock = 'Fill'
$diagramViewport.AutoScroll = $true
$diagramViewport.BackColor = [Drawing.Color]::White
$diagram = [Windows.Forms.Panel]::new()
$diagram.Dock = 'Top'
$diagram.Height = 310
$diagram.BackColor = [Drawing.Color]::White
$diagramViewport.Controls.Add($diagram)
$diagramPage.Controls.AddRange(@($diagramViewport,$diagramDetail,$diagramHeader))
$diagramColors = @{
    木=[Drawing.Color]::FromArgb(35,160,55); 火=[Drawing.Color]::FromArgb(207,24,20)
    土=[Drawing.Color]::FromArgb(151,117,43); 金=[Drawing.Color]::FromArgb(220,145,27)
    水=[Drawing.Color]::FromArgb(36,118,219)
}
$diagramInk = [Drawing.Color]::FromArgb(103,103,103)
$ganzhiElements = @{ 木='甲乙寅卯'; 火='丙丁巳午'; 土='戊己辰戌丑未'; 金='庚辛申酉'; 水='壬癸亥子' }
$diagramSource = '《五行大义》五行相生克相关篇章'

function Select-DiagramMode([string]$mode) {
    $state.diagramMode = $mode
    $choices = switch ($mode) {
        '干支' { @('全部关系','天干','地支') }
        '流通' { @('相生 · 天干与地支','相克 · 天干与地支','相生 · 天干','相生 · 地支','相克 · 天干','相克 · 地支') }
        '宫位' { @('年柱 · 祖辈','月柱 · 父母／兄弟同辈','日柱 · 配偶','时柱 · 子女') }
        '六亲' { @('祖辈','父亲','母亲','兄弟姐妹','配偶','子女') }
    }
    $diagramPicker.BeginUpdate()
    try {
        $diagramPicker.Items.Clear()
        $diagramPicker.Items.AddRange([object[]]$choices)
        $diagramPicker.AccessibleName = $mode + '筛选'
        $diagramPicker.SelectedIndex = if ($mode -eq '六亲') { 2 } else { 0 }
    } finally { $diagramPicker.EndUpdate() }
    foreach ($entry in $diagramButtons.GetEnumerator()) {
        $entry.Value.BackColor = if ($entry.Key -eq $mode) { [Drawing.Color]::White } else { $diagramHeader.BackColor }
    }
    $diagramViewport.AutoScrollPosition = [Drawing.Point]::Empty
    Refresh-Diagram
}

function Refresh-Diagram {
    $model = $state.diagramModel
    $state.diagramLines = @()
    $state.diagramHitAreas = @()
    $state.diagramHighlights = @()
    $state.diagramPalace = -1
    $state.diagramKin = $null
    $state.diagramTop = 30
    $diagram.Height = 310
    if (!$model) {
        $diagramDetail.Text = '完成排盘后可查看图示。'
        $diagram.Invalidate()
        return
    }
    $filter = [Math]::Max(0,$diagramPicker.SelectedIndex)
    switch ($state.diagramMode) {
        '干支' {
            $state.diagramLines = @($model.relations | Where-Object {
                $filter -eq 0 -or ($filter -eq 1 -and $_.field -eq 'stem') -or ($filter -eq 2 -and $_.field -eq 'branch')
            })
            $diagramDetail.Text = '天干关系画在上方，地支关系画在下方。同一组干支可显示多条关系。点有注释的连线可看组合、参与柱位和出处。'
        }
        '流通' {
            $type = if ($filter -in @(0,2,3)) { '生' } else { '克' }
            $field = if ($filter -in @(2,4)) { 'stem' } elseif ($filter -in @(3,5)) { 'branch' } else { '' }
            $state.diagramLines = @($model.links | Where-Object { $_.type -eq $type -and (!$field -or $_.field -eq $field) })
            $descriptions = @($state.diagramLines | ForEach-Object {
                "$($_.fromChar)$($_.fromElement)$($_.type)$($_.toChar)$($_.toElement)"
            })
            $summary = if ($descriptions.Count) { $descriptions -join '；' } else { '当前筛选下无连线。' }
            $diagramDetail.Text = $summary + [Environment]::NewLine + '同层五行相生克示意，箭头表示方向。强弱与通关条件需另核。参考 ' + $diagramSource
            $groupsFound = @($model.relations | Where-Object status -eq '三支齐见' | ForEach-Object { $_.characters + ' ' + $_.label })
            if ($groupsFound.Count) {
                $diagramDetail.Text += [Environment]::NewLine + '三支齐见 · ' + ($groupsFound -join '；')
            }
        }
        '宫位' {
            $col = $model.columns[$filter]
            $state.diagramPalace = $col.index
            $matched = @($model.relations | Where-Object { $_.positions -contains $col.index } | ForEach-Object { $_.characters + ' ' + (Get-RelationLabel $_) })
            $relationText = if ($matched.Count) { $matched -join '；' } else { '本页已启用的关系中未见命中。' }
            $availability = if (!$col.branch) { '该柱缺失，宫位仅作位置说明。' } else { '' }
            $diagramDetail.Text = "$($col.label)参看$($col.palace)。$availability" + [Environment]::NewLine +
                $relationText + [Environment]::NewLine + $model.palaceSource + ' ' + $model.palaceUrl
            if ($col.alternatePalace) {
                $alternate = $col.alternatePalace
                $diagramDetail.Text += [Environment]::NewLine + '异说 · ' + $alternate.scope + ' ' + $alternate.source + ' ' + $alternate.url
            }
        }
        '六亲' {
            $kin = $model.roles[$filter]
            $state.diagramKin = $kin
            $state.diagramHighlights = @($kin.matches)
            for ($i=0; $i -lt $model.columns.Count; $i++) {
                if ($model.columns[$i].key -eq $kin.palace) { $state.diagramPalace = $i }
            }
            $starText = if ($kin.gods.Count) { $kin.gods -join '、' } else { '本口径仅列宫位' }
            $hits = @($kin.matches | ForEach-Object {
                $where = if ($_.field -eq 'hidden') { '藏干' } else { '天干' }
                "$($model.columns[$_.column].label)$where $($_.character) $($_.god)"
            })
            $hitText = if ($hits.Count) { $hits -join '；' } elseif ($kin.gods.Count) { '已知四柱中未见对应星。' } else { '' }
            $palaceText = if ($state.diagramPalace -ge 0) { $model.columns[$state.diagramPalace].label + '参看' } else { '固定宫位暂不指定' }
            $diagramDetail.Text = "$($kin.name)　星位 $starText　宫位 $palaceText" + [Environment]::NewLine +
                $hitText + [Environment]::NewLine + $kin.source + ' ' + $kin.url
        }
    }
    $above = @($state.diagramLines | Where-Object field -eq 'stem').Count
    $below = @($state.diagramLines | Where-Object field -eq 'branch').Count
    $state.diagramTop = 32 + $above*39
    $diagram.Height = [Math]::Max(310,($state.diagramTop + 177 + $below*39))
    $diagram.Invalidate()
}

$diagramPicker.Add_SelectedIndexChanged({ if ($diagramPicker.SelectedIndex -ge 0) { Refresh-Diagram } })
$diagram.Add_SizeChanged({ $diagram.Invalidate() })
function Get-RelationLabel($relation) {
    if ($relation.label) { return $relation.label }
    return $relation.type
}

function Get-GroupAnnotation($relation) {
    return "$($relation.characters)　$($relation.label)　$($relation.status)" + [Environment]::NewLine +
        "参与柱位 · $($relation.columns)" + [Environment]::NewLine +
        $(if ($relation.note) { $relation.note } else { '五行是此组的传统归类，实际合化条件另核。' }) + [Environment]::NewLine +
        $relation.source + ' ' + $relation.url
}

$relationsGrid.Add_CellClick({
    param($sender,$event)
    if ($event.RowIndex -lt 0) { return }
    $relation = $sender.Rows[$event.RowIndex].Tag
    if ($relation.source) {
        [void][Windows.Forms.MessageBox]::Show($form,(Get-GroupAnnotation $relation),'三合与三会')
    }
})

$diagram.Add_MouseClick({
    param($sender,$event)
    if ($state.diagramMode -eq '干支') {
        $area = $state.diagramHitAreas | Where-Object {
            $event.X -ge $_.Left -and $event.X -le $_.Right -and
                $event.Y -ge $_.Top -and $event.Y -le $_.Bottom
        } | Select-Object -First 1
        if ($area) { $diagramDetail.Text = Get-GroupAnnotation $area.Relation }
        return
    }
    if ($state.diagramMode -ne '宫位' -or !$state.diagramModel -or !$sender.ClientSize.Width) { return }
    $diagramPicker.SelectedIndex = [Math]::Min(3,[int][Math]::Floor(4*$event.X/$sender.ClientSize.Width))
})
$diagram.Add_Paint({
    param($sender,$event)
    $model = $state.diagramModel
    if (!$model) { return }
    $g = $event.Graphics
    $g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $edgePen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(185,185,185),1)
    $flowPen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(64,111,101),2)
    $flowPen.CustomEndCap = [Drawing.Drawing2D.AdjustableArrowCap]::new(4,5)
    $labelBrush = [Drawing.SolidBrush]::new($diagramInk)
    $highlightBrush = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(249,242,224))
    $center = [Drawing.StringFormat]::new()
    $center.Alignment = 'Center'
    $x = @(0..3 | ForEach-Object { [single](($_+0.5)*$sender.ClientSize.Width/4) })
    $top = $state.diagramTop
    $yLevels = @{stem=25;branch=($top+151)}
    $hitAreas = [Collections.Generic.List[object]]::new()
    try {
        foreach ($line in @($state.diagramLines)) {
            $y = [single]$yLevels[$line.field]
            $yLevels[$line.field] += 39
            $caption = Get-RelationLabel $line
            if ($state.diagramMode -eq '流通') {
                $start = $x[$line.from]; $end = $x[$line.to]
                $direction = [Math]::Sign($end-$start)
                $g.DrawLine($flowPen,[single]($start+15*$direction),$y,[single]($end-15*$direction),$y)
                $points = @(@{X=$start;Character=$line.fromChar},@{X=$end;Character=$line.toChar})
            } else {
                $ordered = @($line.positions | Sort-Object)
                $start = $x[$ordered[0]]; $end = $x[$ordered[-1]]
                if ($ordered.Count -gt 1) { $g.DrawLine($edgePen,$start,$y,$end,$y) }
                if ($line.source) {
                    $hitAreas.Add(@{Left=[Math]::Min($start-14,($start+$end)/2-55); Right=[Math]::Max($end+14,($start+$end)/2+55); Top=$y-26; Bottom=$y+12; Relation=$line})
                }
                $points = @(foreach ($index in $ordered) {
                    $col = $model.columns[$index]
                    @{X=$x[$index]; Character=$(if ($ordered.Count -eq 1) { $line.characters } else { $col.($line.field).character })}
                })
            }
            foreach ($point in $points) {
                $g.FillEllipse([Drawing.Brushes]::White,[single]($point.X-14),[single]($y-14),[single]28,[single]28)
                $g.DrawEllipse($edgePen,[single]($point.X-14),[single]($y-14),[single]28,[single]28)
                $g.DrawString($point.Character,$font,$labelBrush,[single]$point.X,[single]($y-9),$center)
            }
            $g.DrawString($caption,$font,$labelBrush,[single](($start+$end)/2),[single]($y-24),$center)
        }
        foreach ($col in $model.columns) {
            $cx = $x[$col.index]
            if ($state.diagramPalace -eq $col.index) {
                $g.FillRectangle($highlightBrush,[single]($cx-54),[single]$top,[single]108,[single]128)
            }
            $g.DrawString($col.label,$font,$labelBrush,$cx,[single]($top+5),$center)
            $y = $top+27
            foreach ($field in @('stem','branch')) {
                $node = $col.$field
                $character = if ($node) { $node.character } else { '—' }
                $color = if ($node -and $diagramColors.ContainsKey($node.element)) { $diagramColors[$node.element] } else { $diagramInk }
                $nodeBrush = [Drawing.SolidBrush]::new($color)
                try {
                    $hit = @($state.diagramHighlights | Where-Object { $_.column -eq $col.index -and ($_.field -eq $field -or ($field -eq 'branch' -and $_.field -eq 'hidden')) })
                    if ($hit.Count) { $g.FillRectangle($highlightBrush,[single]($cx-36),[single]$y,[single]72,[single]36) }
                    $g.DrawString($character,$script:pillarFont,$nodeBrush,$cx,[single]$y,$center)
                } finally { $nodeBrush.Dispose() }
                $y += 38
            }
            if ($state.diagramMode -eq '宫位') {
                $palaceCaption = if ($col.alternatePalace) { $col.palace + '／' + $col.alternatePalace.label } else { $col.palace }
                $g.DrawString($palaceCaption,$font,$labelBrush,$cx,[single]$y,$center)
            }
            if ($state.diagramMode -eq '六亲') {
                $matches = @($state.diagramHighlights | Where-Object column -eq $col.index | ForEach-Object {
                    if ($_.field -eq 'hidden') { '藏' + $_.character + ' ' + $_.god } else { $_.character + ' ' + $_.god }
                })
                if ($matches.Count) { $g.DrawString(($matches -join '　'),$font,$labelBrush,$cx,[single]$y,$center) }
            }
        }
    } finally {
        $state.diagramHitAreas = $hitAreas.ToArray()
        $center.Dispose(); $edgePen.Dispose(); $flowPen.Dispose(); $labelBrush.Dispose(); $highlightBrush.Dispose()
    }
})
Select-DiagramMode '干支'

function Format-ShenshaExplanation($row, $annotation) {
    $hit = $row.Tag
    $rule = if ($hit.variant) { $hit.variant } else { '见下方起例与书证' }
    return @(
        "$($hit.name)　·　$($row.Cells[1].Value)"
        ('这盘怎么查　' + $row.Cells[2].Value)
        ('采用的起例　' + $rule)
        $hit.description
        ('如何理解　' + $annotation.note)
        ('查法出处　' + $hit.source)
        $hit.url
    ) -join ([Environment]::NewLine*2)
}

function Show-ShenshaNotes($rows, [int]$selectedHit = 0) {
    $dialog = [Windows.Forms.Form]::new()
    $dialog.Text = '神煞注释'
    $dialog.Font = $font
    $dialog.StartPosition = 'CenterParent'
    Set-ReadingDialogSize $dialog 1000 700
    $choices = [Windows.Forms.ListBox]::new()
    $choices.Dock = 'Left'
    $choices.Width = 206
    $infoTabs = [Windows.Forms.TabControl]::new()
    $infoTabs.Dock = 'Fill'
    $details = $null
    $references = $null
    foreach ($caption in @('查法与注释','古籍原文与对读')) {
        $page = [Windows.Forms.TabPage]::new($caption)
        $field = [Windows.Forms.TextBox]::new()
        $field.Dock = 'Fill'
        $field.Multiline = $true
        $field.ReadOnly = $true
        $field.ScrollBars = 'Vertical'
        $field.BackColor = [Drawing.Color]::White
        $field.Font = $readingFont
        $page.Controls.Add($field)
        $infoTabs.TabPages.Add($page)
        if (!$details) { $details = $field } else { $references = $field }
    }
    foreach ($row in $rows) {
        [void]$choices.Items.Add(('{0} · {1}' -f $row.Cells[0].Value,$row.Cells[1].Value))
    }
    $memo = @{}
    $choices.Add_SelectedIndexChanged({
        if ($choices.SelectedIndex -lt 0) { return }
        $row = $rows[$choices.SelectedIndex]
        $hit = $row.Tag
        $key = $hit.name + '|' + $hit.url
        try {
            if (!$memo.ContainsKey($key)) { $memo[$key] = Invoke-Bridge @{action='shenshaAnnotation';hit=$hit} }
            $annotation = $memo[$key]
            $details.Text = Format-ShenshaExplanation $row $annotation
            $parts = @(foreach ($passage in @($annotation.passages)) {
                if (!$passage) { continue }
                $text = $passage.passage -replace '\{\{SK anchor\|[^}]+\}\}',''
                if ($text.Length -gt 3200) { $text = $text.Substring(0,3200) + [Environment]::NewLine + '〔节录；可在神煞词典继续翻阅本地原文〕' }
                @($passage.kind + ' · ' + $passage.source + ' · ' + $passage.title,$passage.url,$text) -join [Environment]::NewLine
            })
            $sections = @()
            if (!$annotation.hasRulePassage) {
                $sections += '当前查法的本地原文未归档。查法出处：' + $hit.source + [Environment]::NewLine + $hit.url
            }
            $sections += $parts
            $references.Text = $sections -join ([Environment]::NewLine*3)
        } catch {
            $details.Text = Format-ShenshaExplanation $row @{note='原文对读暂不可用，当前查法见上方命中条件。'}
            $references.Text = $_.Exception.Message
        }
    }.GetNewClosure())
    $dialog.Controls.Add($infoTabs)
    $dialog.Controls.Add($choices)
    $choices.SelectedIndex = $selectedHit
    try { [void]$dialog.ShowDialog($form) } finally { $dialog.Dispose() }
}

$candidate = Add-Control ComboBox '' 706 165 257 29
$candidate.Anchor = 'Top,Right'
$candidate.DropDownStyle = 'DropDownList'
$candidate.Visible = $false
$libraryPage = New-Object Windows.Forms.TabPage('书籍知识库')
$libraryPage.BackColor = $paper
$tabs.TabPages.Add($libraryPage)
$libraryHeader = New-Object Windows.Forms.Panel
$libraryHeader.Dock = 'Top'
$libraryHeader.Height = 43
$librarySchool = New-Object Windows.Forms.ComboBox
$librarySchool.SetBounds(8,8,170,26)
$librarySchool.DropDownStyle = 'DropDownList'
$librarySchool.AccessibleName = '参考体系'
$libraryMethod = New-Object Windows.Forms.ComboBox
$libraryMethod.SetBounds(188,8,192,26)
$libraryMethod.DropDownStyle = 'DropDownList'
$libraryMethod.AccessibleName = '研究取法'
$librarySearch = New-Object Windows.Forms.TextBox
$librarySearch.SetBounds(390,8,246,27)
$librarySearch.AccessibleName = '书目和条目搜索'
$libraryHeader.Controls.AddRange(@($librarySchool,$libraryMethod,$librarySearch))
$libraryRows = New-Object Windows.Forms.ListView
$libraryRows.Dock = 'Fill'
$libraryRows.FullRowSelect = $true
$libraryRows.HideSelection = $false
$libraryRows.MultiSelect = $false
$libraryRows.View = 'Details'
[void]$libraryRows.Columns.Add('主题或书目',220)
[void]$libraryRows.Columns.Add('书籍与版本',236)
[void]$libraryRows.Columns.Add('状态',166)
$libraryPage.Controls.Add($libraryRows)
$libraryPage.Controls.Add($libraryHeader)

function Initialize-Library {
    if ($state.library) { return }
    $state.library = Invoke-Bridge @{action='classicsLibrary'}
    [void]$librarySchool.Items.Add('全部参考体系')
    foreach ($group in $state.library.schools) { [void]$librarySchool.Items.Add($group.name) }
    [void]$libraryMethod.Items.Add('全部取法')
    foreach ($group in $state.library.categories) { [void]$libraryMethod.Items.Add($group.name) }
    $librarySchool.SelectedIndex = 0
    $libraryMethod.SelectedIndex = 0
    Refresh-Library
}

function Add-LibraryRow($title,$edition,$tag,$statusText) {
    $item = New-Object Windows.Forms.ListViewItem($title)
    [void]$item.SubItems.Add($edition)
    [void]$item.SubItems.Add($statusText)
    $item.Tag = $tag
    [void]$libraryRows.Items.Add($item)
}

function Refresh-Library {
    if (!$state.library -or $librarySchool.SelectedIndex -lt 0 -or $libraryMethod.SelectedIndex -lt 0) { return }
    $school = if ($librarySchool.SelectedIndex -gt 0) { $state.library.schools[$librarySchool.SelectedIndex-1].id }
    $method = if ($libraryMethod.SelectedIndex -gt 0) { $state.library.categories[$libraryMethod.SelectedIndex-1].id }
    $query = $librarySearch.Text.Trim()
    $libraryRows.BeginUpdate()
    try {
        $libraryRows.Items.Clear()
        $entryList = @($state.library.entries | Where-Object {
            (!$school -or $school -in $_.source.schoolIds) -and
            (!$method -or $method -in $_.categoryIds) -and
            (!$query -or (@($_.title,$_.topic,$_.summary,$_.source.book,$_.source.author,$_.source.lineage) -join ' ').IndexOf($query,[StringComparison]::OrdinalIgnoreCase) -ge 0)
        })
        if (!$method) {
            foreach ($source in $state.library.sources) {
                if ($school -and $school -notin $source.schoolIds) { continue }
                if ($query -and (@($source.book,$source.author,$source.edition,$source.lineage) -join ' ').IndexOf($query,[StringComparison]::OrdinalIgnoreCase) -lt 0) { continue }
                $label = if ($source.role) { $source.role } else { '参考书目' }
                Add-LibraryRow $source.book $source.edition @{kind='source';data=$source} $label
            }
        }
        foreach ($entry in $entryList) {
            Add-LibraryRow $entry.title $entry.source.book @{kind='entry';data=$entry} $entry.status
        }
    } finally { $libraryRows.EndUpdate() }
}

function Open-ArchivedSource($source,[switch]$VerifyOnly) {
    $pages = @(Invoke-Bridge @{action='classicsArchive'; sourceId=$source.id})
    if ($pages.Count -eq 0) {
        [void][Windows.Forms.MessageBox]::Show($form,
            ($source.book + [Environment]::NewLine + $source.author + [Environment]::NewLine +
            $source.edition + [Environment]::NewLine + $source.lineage + [Environment]::NewLine +
            $source.role + [Environment]::NewLine + $source.availability + [Environment]::NewLine +
            $source.evidence + [Environment]::NewLine + $source.editionEvidenceUrl + [Environment]::NewLine + $source.url),
            '书籍知识库')
        return
    }
    $dialog = New-Object Windows.Forms.Form
    $dialog.Text = $source.book + ' · 电子录文'
    Set-ReadingDialogSize $dialog 1000 700
    $dialog.StartPosition = 'CenterParent'
    $dialog.BackColor = $paper
    $dialog.Font = $font
    $body = New-Object Windows.Forms.TextBox
    $body.Multiline = $true
    $body.ReadOnly = $true
    $body.ScrollBars = 'Vertical'
    $body.Dock = 'Fill'
    $body.WordWrap = $true
    $body.Font = $readingFont
    $body.BackColor = [Drawing.Color]::White
    $picker = New-Object Windows.Forms.ComboBox
    $picker.DropDownStyle = 'DropDownList'
    $picker.Dock = 'Top'
    foreach($page in $pages){ [void]$picker.Items.Add($page.title) }
    $dialog.Controls.Add($body)
    $dialog.Controls.Add($picker)
    $picker.Tag = @{ body=$body; pages=$pages; sourceId=$source.id }
    $picker.Add_SelectedIndexChanged({
        param($sender,$event)
        if($sender.SelectedIndex -lt 0){ return }
        $context = $sender.Tag
        try {
            $page = $context.pages[$sender.SelectedIndex]
            $context.body.Text = Invoke-Bridge @{action='readClassicsPage';sourceId=$context.sourceId;file=$page.file}
        } catch { $context.body.Text = $_.Exception.Message }
    })
    $picker.SelectedIndex = 0
    try {
        if ($VerifyOnly) {
            if (!$body.Text.Contains('oldid=') -or $body.Text.Length -lt 500) { throw 'Archive dialog failed to load first chapter' }
            if ($pages.Count -gt 1) {
                $previous = $body.Text
                $picker.SelectedIndex = 1
                if ($body.Text -eq $previous -or !$body.Text.Contains('oldid=')) { throw 'Archive dialog did not switch chapter' }
            }
        } else { [void]$dialog.ShowDialog($form) }
    } finally { $dialog.Dispose() }

}
function Open-LibraryRecord($tag) {
    $item = $tag.data
    if ($tag.kind -eq 'source') {
        Open-ArchivedSource $item
        return
    } else {
        $body = @($item.source.book + ' · ' + $item.location,$item.source.edition,$item.source.layer,
            $item.summary,$item.conditions,$item.status,$item.url) -join [Environment]::NewLine
        foreach ($peer in $state.library.entries) {
            if ($peer.id -ne $item.id -and $peer.comparison -eq $item.comparison) {
                $body += [Environment]::NewLine*2 + $peer.source.book + ' · ' + $peer.location +
                    [Environment]::NewLine + $peer.summary + [Environment]::NewLine + $peer.url
            }
        }
    }
    [void][Windows.Forms.MessageBox]::Show($form,$body,'书籍知识库')
}

$librarySchool.Add_SelectedIndexChanged({ Refresh-Library })
$libraryMethod.Add_SelectedIndexChanged({ Refresh-Library })
$librarySearch.Add_TextChanged({ Refresh-Library })
$libraryRows.Add_ItemActivate({ if ($libraryRows.SelectedItems.Count) { Open-LibraryRecord $libraryRows.SelectedItems[0].Tag } })
$tabs.Add_SelectedIndexChanged({
    if ($tabs.SelectedTab -eq $libraryPage) {
        try { Initialize-Library } catch { $status.Text = $_.Exception.Message }
    }
})

$noteLabel = Add-Control Label '个人笔记' 260 611 130 25
$noteLabel.Anchor = 'Bottom,Left'
$note = Add-Control TextBox '' 260 639 703 108
$note.Multiline = $true
$note.ScrollBars = 'Vertical'
$note.Anchor = 'Bottom,Left,Right'


# Main navigation follows the desktop reference. The same grid instances remain
# attached to the chart so record loading and branch annotations stay in sync.
$gold = [Drawing.Color]::FromArgb(176,148,91)
$navText = [Drawing.Color]::FromArgb(125,125,125)
$navButtons = @{}
function Add-Navigation($caption, $top, $activate) {
    $button = Add-Control Button $caption 16 $top 150 54
    $button.FlatStyle = 'Flat'
    $button.FlatAppearance.BorderSize = 0
    $button.BackColor = [Drawing.Color]::White
    $button.ForeColor = $navText
    $button.Font = [Drawing.Font]::new('Microsoft YaHei UI',11)
    $button.Cursor = [Windows.Forms.Cursors]::Hand
    $button.Add_Click($activate)
    $navButtons[$caption] = $button
}

$banner = Add-Control Panel '' 184 16 1138 96
$banner.Anchor = 'Top,Left,Right'
$banner.BackColor = [Drawing.Color]::FromArgb(24,21,17)
$bannerTitle = New-Object Windows.Forms.Label
$bannerTitle.SetBounds(26,22,240,52)
$bannerTitle.Font = [Drawing.Font]::new('Microsoft YaHei UI',24,[Drawing.FontStyle]::Bold)
$bannerTitle.ForeColor = $gold
$bannerTitle.AutoEllipsis = $true
$bannerDates = New-Object Windows.Forms.Label
$bannerDates.SetBounds(280,24,620,50)
$bannerDates.ForeColor = [Drawing.Color]::White
$bannerDates.Anchor = 'Top,Left,Right'
$edit = New-Object Windows.Forms.Button
$edit.Text = '编辑'
$edit.SetBounds(1020,30,86,34)
$edit.Anchor = 'Top,Right'
$edit.FlatStyle = 'Flat'
$edit.ForeColor = $gold
$edit.BackColor = $banner.BackColor
$edit.Add_Click({ Select-Workspace '设置' })
$banner.Controls.AddRange(@($bannerTitle,$bannerDates,$edit))

$editor = Add-Control Panel '' 184 126 1138 178
$editor.BackColor = [Drawing.Color]::White
$editor.Anchor = 'Top,Left,Right'
foreach ($control in @($form.Controls)) {
    if ($control -in @($tabs,$status,$candidate,$note,$noteLabel,$banner,$editor) -or $control.Left -lt 260) { continue }
    $control.Location = [Drawing.Point]::new($control.Left-235,$control.Top-34)
    $editor.Controls.Add($control)
}
$heading.Visible = $false
$recordsLabel = $form.Controls | Where-Object { $_.Text -eq '命盘档案' } | Select-Object -First 1
$recordsLabel.Visible = $false
$recordPanel = Add-Control Panel '' 184 126 1138 665
$recordPanel.Anchor = 'Top,Bottom,Left,Right'
$recordPanel.BackColor = [Drawing.Color]::White
$recordPanel.Controls.AddRange(@($search,$history,$new))
$search.SetBounds(18,16,1098,26)
$search.Anchor = 'Top,Left,Right'
$history.SetBounds(18,54,1098,540)
$history.Anchor = 'Top,Bottom,Left,Right'
$new.SetBounds(18,608,150,36)
$status.SetBounds(196,803,1114,25)
$status.Anchor = 'Bottom,Left,Right'
$candidate.SetBounds(943,119,365,28)
$candidate.Anchor = 'Top,Right'
$tabs.SetBounds(184,151,1138,640)
$tabs.Appearance = 'FlatButtons'
$tabs.SizeMode = 'Fixed'
$tabs.ItemSize = [Drawing.Size]::new(1,1)

function Add-WorkspacePage($caption) {
    $page = [Windows.Forms.TabPage]::new($caption)
    $page.BackColor = [Drawing.Color]::White
    [void]$tabs.TabPages.Add($page)
    return ,$page
}
function New-WorkspaceGrid($parent, [float[]]$columns, [float[]]$rows) {
    $layout = [Windows.Forms.TableLayoutPanel]::new()
    $layout.Dock = 'Fill'
    $layout.Padding = [Windows.Forms.Padding]::new(6)
    $layout.ColumnCount = $columns.Count
    $layout.RowCount = $rows.Count
    foreach ($weight in $columns) { [void]$layout.ColumnStyles.Add([Windows.Forms.ColumnStyle]::new('Percent',$weight)) }
    foreach ($weight in $rows) { [void]$layout.RowStyles.Add([Windows.Forms.RowStyle]::new('Percent',$weight)) }
    [void]$parent.Controls.Add($layout)
    return ,$layout
}
function Add-ChartCard($layout, $title, $content, $column, $row) {
    $card = [Windows.Forms.Panel]::new()
    $card.Dock = 'Fill'
    $card.Margin = [Windows.Forms.Padding]::new(6)
    $card.BorderStyle = 'FixedSingle'
    $heading = [Windows.Forms.Label]::new()
    $heading.Text = $title
    $heading.Dock = 'Top'
    $heading.Height = 31
    $heading.TextAlign = 'MiddleCenter'
    $heading.BackColor = [Drawing.Color]::FromArgb(247,247,247)
    if ($content) {
        $content.Dock = 'Fill'
        $card.Controls.Add($content)
    }
    $card.Controls.Add($heading)
    $layout.Controls.Add($card,$column,$row)
    return ,$card
}

$basicPage = $fourGrid.Parent
$basicPage.Text = '基本排盘'
$basicLayout = New-WorkspaceGrid $basicPage @(55,45) @(76,24)
$basicPillarCard = Add-ChartCard $basicLayout '四柱' $fourGrid 0 0
$readingButton = [Windows.Forms.Button]::new()
$readingButton.Text = '月令格局解读'
$reportButton = [Windows.Forms.Button]::new()
$reportButton.Text = '综合报告'
$compareButton = [Windows.Forms.Button]::new()
$compareButton.Text = '取格两法对照'
$rankButton = [Windows.Forms.Button]::new()
$rankButton.Text = '格局高低'
$readingActions = [Windows.Forms.TableLayoutPanel]::new()
$readingActions.Dock = 'Bottom'
$readingActions.Height = 34
$readingActions.ColumnCount = 4
$readingActions.RowCount = 1
foreach ($weight in @(26,25,25,24)) {
    [void]$readingActions.ColumnStyles.Add([Windows.Forms.ColumnStyle]::new('Percent',$weight))
}
[void]$readingActions.RowStyles.Add([Windows.Forms.RowStyle]::new('Percent',100))
foreach ($item in @($readingButton,$reportButton,$compareButton,$rankButton)) {
    $item.Dock = 'Fill'
    $item.Margin = [Windows.Forms.Padding]::new(2)
    [void]$readingActions.Controls.Add($item)
}
$rightPanel = [Windows.Forms.Panel]::new()
$rightPanel.Dock = 'Fill'
$basicLayout.Controls.Add($rightPanel,1,0)
$reportsLayout = New-WorkspaceGrid $rightPanel @(100) @(23,77)
$userReportButton = [Windows.Forms.Button]::new()
$userReportButton.Text = '打开 AI 命盘解读'
$userReportCard = Add-ChartCard $reportsLayout '用户端' $userReportButton 0 0
$classicsCard = Add-ChartCard $reportsLayout 'AI 分析资料 · 智能古籍参考' $classicsGrid 0 1
$classicsCard.Controls.Add($readingActions)
$classicsGrid.SendToBack()
function Open-MonthlyReading([switch]$VerifyOnly) {
    if (!$state.chart -or !$state.board) { return }
    $dialog = [Windows.Forms.Form]::new()
    $dialog.Text = '枢元 · 解盘'
    $dialog.StartPosition = 'CenterParent'
    Set-ReadingDialogSize $dialog 1000 700
    $dialog.Font = $font
    $school = [Windows.Forms.ComboBox]::new()
    $school.Dock = 'Top'
    $school.DropDownStyle = 'DropDownList'
    [void]$school.Items.Add('子平真诠 · 月令格局')
    $school.SelectedIndex = 0
    $output = [Windows.Forms.TextBox]::new()
    $output.Multiline = $true
    $output.ReadOnly = $true
    $output.ScrollBars = 'Vertical'
    $output.Dock = 'Fill'
    $output.WordWrap = $true
    $output.Font = $readingFont
    $output.BackColor = [Drawing.Color]::White
    $online = [Windows.Forms.Button]::new()
    $online.Text = '调用 DeepSeek 提示阅读重点'
    $online.Dock = 'Bottom'
    $online.Height = 34
    $render = {
        param([bool]$requestOnline)
        $reading = Invoke-Bridge @{
            action = 'baziReading'; schoolId = 'ziping-monthly'
            pillars = $state.board.pillars; online = $requestOnline
        }
        if ($reading.status -ne 'preliminary') { $output.Text = '当前命盘信息不足，无法解读。'; return }
        $lines = @($reading.school.name + '（' + $reading.school.version + '）', '')
        foreach ($item in $reading.evidence) {
            $mark = if ($reading.highlight -eq $item.id) { '【阅读重点】' } else { '' }
            $lines += $mark + $item.text
            $lines += '依据：《' + $item.source.book + '》〈' + $item.source.chapter + '〉 ' + $item.source.url
            $lines += ''
        }
        $lines += $reading.limitations
        switch ($reading.apiStatus) {
            'missing_key' { $lines += '尚未配置 DeepSeek 密钥，已展示本地解读。' }
            'unavailable' { $lines += 'DeepSeek 暂时无法连接或请求失败，已展示本地解读。' }
            'invalid_response' { $lines += 'DeepSeek 返回未通过检查，已展示本地解读。' }
        }
        $output.Text = $lines -join [Environment]::NewLine
    }
    $online.Add_Click({
        $confirm = [Windows.Forms.MessageBox]::Show($dialog, '将发送已命中的排盘规则摘要给 DeepSeek，不发送姓名、出生日期、地点和断事笔记。继续吗？', '调用 DeepSeek', 'YesNo')
        if ($confirm -ne 'Yes') { return }
        $online.Enabled = $false
        $dialog.UseWaitCursor = $true
        try { & $render $true } catch { $status.Text = $_.Exception.Message }
        finally { $dialog.UseWaitCursor = $false; $online.Enabled = $true }
    })
    $dialog.Controls.Add($output)
    $dialog.Controls.Add($school)
    $dialog.Controls.Add($online)
    try {
        & $render $false
        if ($VerifyOnly) { return $output.Text }
        [void]$dialog.ShowDialog($form)
    }
    catch { if ($VerifyOnly) { throw }; $status.Text = $_.Exception.Message }
    finally { $dialog.Dispose() }
}
$readingButton.Add_Click({ Open-MonthlyReading })
function Show-TextDialog($caption, [string]$body, [int]$width = 760, [int]$height = 560, $extraActions = $null) {
    $dialog = [Windows.Forms.Form]::new()
    $dialog.Text = $caption
    $dialog.StartPosition = 'CenterParent'
    Set-ReadingDialogSize $dialog $width $height
    $dialog.Font = $font
    $box = [Windows.Forms.TextBox]::new()
    $box.Multiline = $true
    $box.ReadOnly = $true
    $box.ScrollBars = 'Vertical'
    $box.Dock = 'Fill'
    $box.WordWrap = $true
    $box.Font = $readingFont
    $box.BackColor = [Drawing.Color]::White
    $box.Text = $body
    # 附加按钮须先加、再让正文占满剩余空间，否则 Dock 顺序会把正文压到按钮下面。
    if ($extraActions) { $dialog.Controls.Add($extraActions) }
    $dialog.Controls.Add($box)
    # 把正文框挂在 Tag 上，调用方可直接改文本，不必按 Controls 下标去猜。
    $dialog.Tag = $box
    return ,$dialog
}
function Open-FullReport([switch]$VerifyOnly, [string]$School = 'ziping') {
    if (!$state.chart -or !$state.board) { return }
    $birthSex = if ($sex.SelectedIndex -eq 0) { 'male' } elseif ($sex.SelectedIndex -eq 1) { 'female' } else { $null }
    # 岁运数据取自当前命盘已排出的大运；未排出则传空，第 11 节按 upstream_missing 处理，
    # 不以原局代拟大运。
    $cycles = @()
    $years = @()
    # 流月之年：优先取当前选中的流年行，其次取选中大运的首年；都没有则不生成流月一层。
    $flowYear = $null
    if ($state.board.luck -and $state.board.luck.status -eq 'ok') {
        $cycles = @($state.board.luck.cycles | ForEach-Object {
            @{ index = $_.index; pillar = $_.pillar; startYear = $_.startYear; endYear = $_.endYear }
        })
        if ($yearGrid.CurrentRow) {
            $stems = '甲乙丙丁戊己庚辛壬癸'
            $branches = '子丑寅卯辰巳午未申酉戌亥'
            $selectedStart = [int]$yearGrid.CurrentRow.Cells[0].Value
            $selectedCycle = $state.board.luck.cycles | Where-Object { $_.startYear -eq $selectedStart } | Select-Object -First 1
            if (!$selectedCycle) {
                $selectedCycle = $state.board.luck.cycles | Where-Object {
                    $_.startYear -le $selectedStart -and $_.endYear -ge $selectedStart
                } | Select-Object -First 1
            }
            if ($selectedCycle) {
                $flowYear = [int]$selectedCycle.startYear
                $years = @(for ($offset = 0; $offset -lt 10; $offset++) {
                    $y = [int]$selectedCycle.startYear + $offset
                    @{
                        year = $y
                        pillar = @{
                            stem = [string]$stems[($y - 4) % 10]
                            branch = [string]$branches[($y - 4) % 12]
                        }
                    }
                })
            }
        }
    }
    if ($yearGrid.CurrentRow) {
        $selectedYearText = [string]$yearGrid.CurrentRow.Cells[0].Value
        $parsedYear = 0
        if ([int]::TryParse($selectedYearText, [ref]$parsedYear) -and $parsedYear -ge 1992 -and $parsedYear -le 2099) {
            $flowYear = $parsedYear
        }
    }
    $flowDate = $null
    $flowMonthIndex = $null
    if ($School -eq 'ziping' -and $dayGrid.CurrentRow -and $monthGrid.CurrentRow) {
        $selectedDate = [string]$dayGrid.CurrentRow.Cells[0].Value
        if ($selectedDate -match '^\d{4}-\d{2}-\d{2}$') {
            $flowDate = $selectedDate
            $flowMonthIndex = [int]$monthGrid.CurrentRow.Index
            $flowYear = [int]$selectedDate.Substring(0,4)
        }
    }
    $climateBirthAt = $null
    $climateBirthThrough = $null
    if ($School -eq 'climate' -and $state.chart.timePrecision -in @('second','minute')) {
        $climateBirthAt = $state.board.monthCommandDay.birthAt
        if ($climateBirthAt -and $state.board.birthTimeWindow.throughInclusive) {
            $climateBirthThrough = $climateBirthAt.Substring(0,11) + $state.board.birthTimeWindow.throughInclusive + '+08:00'
        }
    }
    $payload = Invoke-Bridge @{
        action = 'reportText'
        school = $School
        birthAt = $climateBirthAt
        birthAtThrough = $climateBirthThrough
        pillars = $state.board.pillars
        dayInMonth = $state.board.dayInMonth
        sex = $birthSex
        cycles = $cycles
        years = $years
        # 第 11 节的流月一层须同时有「流月之年」与「流运规则」，缺一则该层不生成。
        # 流月之年取当前选中的流年（未选中则取大运首年），规则取当前命盘所用排盘规则。
        flowYear = $flowYear
        flowDate = $flowDate
        flowMonthIndex = $flowMonthIndex
        ruleVersion = $state.chartRule
    }
    $text = $payload.text
    if ($VerifyOnly) { return $text }
    # 本地报告先出，DeepSeek 只在按钮按下时才调用；无密钥或断网时本地文本照样完整可读。
    $actions = [Windows.Forms.TableLayoutPanel]::new()
    $actions.Dock = 'Bottom'
    $actions.Height = 34
    $actions.ColumnCount = 2
    $actions.RowCount = 1
    $weights = @(50,50)
    foreach ($weight in $weights) {
        [void]$actions.ColumnStyles.Add([Windows.Forms.ColumnStyle]::new('Percent',$weight))
    }
    [void]$actions.RowStyles.Add([Windows.Forms.RowStyle]::new('Percent',100))
    $copyButton = [Windows.Forms.Button]::new()
    $copyButton.Text = '复制全文'
    $aiButton = [Windows.Forms.Button]::new()
    $aiButton.Text = '调用 DeepSeek 提示阅读重点'
    $buttons = @($copyButton,$aiButton)
    foreach ($item in $buttons) {
        $item.Dock = 'Fill'
        $item.Margin = [Windows.Forms.Padding]::new(2)
        [void]$actions.Controls.Add($item)
    }
    $title = switch ($School) {
        'support' { '枢元 · 扶抑派综合报告' }
        'climate' { '枢元 · 调候派综合报告' }
        'blind' { '枢元 · 盲派综合报告（段氏思路）' }
        default { '枢元 · 子平综合报告' }
    }
    $dialog = New-ReportView $form $title $text 1000 780 $actions
    $reportArgs = @{
        school = $School
        dayInMonth = $state.board.dayInMonth
        birthAt = $climateBirthAt
        birthAtThrough = $climateBirthThrough
        pillars = $state.board.pillars; sex = $birthSex; cycles = $cycles; years = $years
        flowYear = $flowYear; flowDate = $flowDate; flowMonthIndex = $flowMonthIndex
        ruleVersion = $state.chartRule
    }
    $copyButton.Add_Click({ try { [Windows.Forms.Clipboard]::SetText($text) } catch { } })
    $aiButton.Add_Click({
        $confirm = [Windows.Forms.MessageBox]::Show($dialog,
            '将把本报告已算定的条目（含书、篇、原句）发送给 DeepSeek，不发送姓名、出生日期与地点。继续吗？',
            '调用 DeepSeek', 'YesNo')
        if ($confirm -ne 'Yes') { return }
        $aiButton.Enabled = $false
        $dialog.UseWaitCursor = $true
        try {
            $reading = Invoke-Bridge ($reportArgs + @{ action = 'reportReading' })
            $lines = @($text, '', ('═' * 30), '【DeepSeek 组织解读】', '')
            switch ($reading.status) {
                'ok' {
                    foreach ($entry in $reading.narrative) {
                        $lines += '── ' + $entry.section
                        $lines += $entry.text
                        $lines += ''
                    }
                    if ($reading.missing.Count -gt 0) {
                        $lines += '缺依据的节：' + ($reading.missing -join '、')
                    }
                    $lines += ''
                    $lines += $reading.note
                }
                'missing_key' { $lines += '尚未配置 DeepSeek 密钥，本地报告已完整可用。' }
                'unavailable' { $lines += 'DeepSeek 暂时无法连接，本地报告已完整可用。' }
                'invalid_response' {
                    $lines += 'DeepSeek 返回未通过检查，未采用。本地报告已完整可用。'
                    foreach ($problem in @($reading.problems)) { if ($problem) { $lines += '  · ' + $problem } }
                }
                'local_only' { $lines += '报告无可引用条目，未调用模型。' + [string]$reading.reason }
                default { $lines += '解读状态：' + [string]$reading.status }
            }
            Set-ReportViewText $dialog ($lines -join [Environment]::NewLine)
            # 解读是追加在全文之后的，落到新内容开头，否则读者还停在报告开头看不见结果。
            Scroll-ReportViewTo $dialog '【DeepSeek 组织解读】'
        }
        catch { $status.Text = $_.Exception.Message }
        finally { $dialog.UseWaitCursor = $false; $aiButton.Enabled = $true }
    })
    try { [void]$dialog.ShowDialog($form) }
    catch { $status.Text = $_.Exception.Message }
    finally { $dialog.Dispose() }
}
function Show-IntegratedEvidence($owner, [string]$id, [switch]$VerifyOnly) {
    $entries = @($owner.Tag.payload.report.evidence)
    if (!$entries.Count) { return }
    $selector = [Windows.Forms.ComboBox]::new()
    $selector.Dock = 'Top'
    $selector.DropDownStyle = 'DropDownList'
    $selector.Font = [Drawing.Font]::new('Microsoft YaHei UI', 11)
    foreach ($entry in $entries) { [void]$selector.Items.Add("依据 $($entry.id)  $($entry.title)") }
    $view = New-ReportView $owner '枢元 · 判断依据' '' 860 620
    $view.Tag.entries = $entries
    $view.Controls.Add($selector)
    $selector.Tag = $view
    $selector.Add_SelectedIndexChanged({
        if ($this.SelectedIndex -lt 0) { return }
        $window = $this.Tag
        $entry = $window.Tag.entries[$this.SelectedIndex]
        $lines = @("【$($entry.title)】", $entry.summary, '', '【盘面与规则】')
        $lines += @($entry.details | ForEach-Object { '  · ' + $_ })
        if (!$entry.details.Count) { $lines += '本条为所示结论或口径说明。' }
        if ($entry.sources.Count) {
            $lines += @('', '【来源与版本】')
            $lines += @($entry.sources | ForEach-Object { '  · ' + $_ })
        }
        Set-ReportViewText $window ($lines -join [Environment]::NewLine)
    })
    $selected = 0
    for ($index = 0; $index -lt $entries.Count; $index++) {
        if ($entries[$index].id -eq $id) { $selected = $index; break }
    }
    $selector.SelectedIndex = $selected
    try {
        if ($VerifyOnly) { return $view.Tag.box.Text }
        [void]$view.ShowDialog($owner)
    } finally { $view.Dispose() }
}

function Open-IntegratedReport([switch]$VerifyOnly, [int]$Year = 0, [switch]$UserFacing, [switch]$VerifyControls) {
    if (!$state.chart -or !$state.board) { return }
    if (!$Year -and !$UserFacing -and $yearGrid.CurrentRow) { $Year = [int]$yearGrid.CurrentRow.Cells[0].Value }
    if (!$Year) { $Year = (Get-Date).Year }
    $birthAt = $null
    $birthThrough = $null
    if ($state.chart.timePrecision -in @('second','minute')) {
        $birthAt = $state.board.monthCommandDay.birthAt
        if ($birthAt -and $state.board.birthTimeWindow.throughInclusive) {
            $birthThrough = $birthAt.Substring(0,11) + $state.board.birthTimeWindow.throughInclusive + '+08:00'
        }
    }
    $request = @{
        action = if ($UserFacing) { 'userReport' } else { 'integratedReport' }
        pillars = $state.board.pillars
        dayInMonth = $state.board.dayInMonth
        sex = if ($sex.SelectedIndex -eq 1) { 'female' } else { 'male' }
        cycles = @($state.board.luck.cycles | Where-Object { $_ } | ForEach-Object {
            @{ index = $_.index; pillar = $_.pillar; startYear = $_.startYear; endYear = $_.endYear }
        })
        ruleVersion = $state.chartRule
        birthAt = $birthAt
        birthAtThrough = $birthThrough
        flowYear = $Year
    }
    $payload = Invoke-Bridge $request
    if ($VerifyOnly) { return $payload }
    $title = if ($UserFacing) { '枢元 · 用户端命盘解读' } else { '枢元 · 综合解读' }
    $view = New-ReportView $form $title $payload.text 1040 790
    $view.Tag.payload = $payload
    $view.Tag.request = $request

    $actions = [Windows.Forms.FlowLayoutPanel]::new()
    $actions.Dock = 'Top'
    $actions.Height = 42
    $actions.Padding = [Windows.Forms.Padding]::new(10, 6, 8, 4)
    $yearLabel = [Windows.Forms.Label]::new()
    $yearLabel.Text = '流年'
    $yearLabel.AutoSize = $true
    $yearLabel.Margin = [Windows.Forms.Padding]::new(2, 6, 4, 0)
    $picker = [Windows.Forms.NumericUpDown]::new()
    $picker.Minimum = 1
    $picker.Maximum = 9999
    $picker.Value = $Year
    $picker.Width = 78
    $switchYear = [Windows.Forms.Button]::new()
    $switchYear.Text = '查看该年'
    $switchYear.Width = 90
    $basisButton = [Windows.Forms.Button]::new()
    $basisButton.Text = '查看依据'
    $basisButton.Width = 100
    $copy = [Windows.Forms.Button]::new()
    $copy.Text = '复制报告'
    $copy.Width = 90
    foreach ($control in @($yearLabel, $picker, $switchYear, $basisButton, $copy)) { [void]$actions.Controls.Add($control) }
    $view.Tag.picker = $picker
    $view.Controls.Add($actions)
    if ($UserFacing) {
        $aiControls = [Windows.Forms.FlowLayoutPanel]::new()
        $aiControls.Dock = 'Top'
        $aiControls.Height = 42
        $aiControls.Padding = [Windows.Forms.Padding]::new(10, 6, 8, 4)
        $provider = [Windows.Forms.ComboBox]::new()
        $provider.DropDownStyle = 'DropDownList'
        $provider.Width = 150
        [void]$provider.Items.Add('本地模型 · Ollama')
        [void]$provider.Items.Add('DeepSeek API')
        $modelLabel = [Windows.Forms.Label]::new()
        $modelLabel.Text = '模型'
        $modelLabel.AutoSize = $true
        $modelName = [Windows.Forms.TextBox]::new()
        $modelName.Width = 145
        $keyLabel = [Windows.Forms.Label]::new()
        $keyLabel.Text = 'API 密钥'
        $keyLabel.AutoSize = $true
        $apiKey = [Windows.Forms.TextBox]::new()
        $apiKey.Width = 170
        $apiKey.UseSystemPasswordChar = $true
        $generate = [Windows.Forms.Button]::new()
        $generate.Text = '生成 AI 解读'
        $generate.Width = 105
        $aiStatus = [Windows.Forms.Label]::new()
        $aiStatus.AutoSize = $true
        $aiStatus.Text = '模型留空时使用已安装的本地模型。'
        foreach ($control in @($provider, $modelLabel, $modelName, $keyLabel, $apiKey, $generate, $aiStatus)) {
            [void]$aiControls.Controls.Add($control)
        }
        $view.Tag.userAI = @{ provider = $provider; model = $modelName; key = $apiKey; keyLabel = $keyLabel; status = $aiStatus }
        $provider.Add_SelectedIndexChanged({
            $fields = $this.FindForm().Tag.userAI
            $cloud = $this.SelectedIndex -eq 1
            $fields.key.Visible = $cloud
            $fields.keyLabel.Visible = $cloud
            $fields.model.Clear()
            $fields.status.Text = if ($cloud) { '点击生成将把四柱和判定依据发送给 DeepSeek。' } else { '模型留空时使用已安装的本地模型。' }
        })
        $generate.Add_Click({
            $window = $this.FindForm()
            $fields = $window.Tag.userAI
            $cloud = $fields.provider.SelectedIndex -eq 1
            $year = [int]$window.Tag.picker.Value
            $aiRequest = $window.Tag.request.Clone()
            $aiRequest.action = 'userAiReport'
            $aiRequest.flowYear = $year
            $aiRequest.provider = if ($cloud) { 'deepseek' } else { 'ollama' }
            $aiRequest.model = $fields.model.Text.Trim()
            if ($cloud -and $fields.key.Text.Trim()) { $aiRequest.apiKey = $fields.key.Text.Trim() }
            $fields.status.Text = '正在生成 AI 解读…'
            $this.Enabled = $false
            $window.UseWaitCursor = $true
            $window.Refresh()
            try {
                $next = Invoke-Bridge $aiRequest
                $window.Tag.request.flowYear = $year
                $window.Tag.payload = $next
                Set-ReportViewText $window $next.text
                $fields.status.Text = switch ($next.aiStatus) {
                    'ok' { 'AI 解读已生成。' }
                    'missing_key' { '请填写 DeepSeek API 密钥。' }
                    'local_model_missing' { 'Ollama 中找不到所选的本地模型。' }
                    'unavailable' { '模型请求失败，当前显示本地简报。' }
                    'invalid_response' { 'AI 返回格式或依据有误，当前显示本地简报。' }
                    default { '当前资料不足，暂未生成 AI 解读。' }
                }
            } catch { $fields.status.Text = $_.Exception.Message }
            finally { $window.UseWaitCursor = $false; $this.Enabled = $true }
        })
        $view.Controls.Add($aiControls)
        $provider.SelectedIndex = 0
    }

    $switchYear.Add_Click({
        $window = $this.FindForm()
        $year = [int]$window.Tag.picker.Value
        if ($year -eq $window.Tag.payload.report.focusYear) { return }
        $window.UseWaitCursor = $true
        try {
            $window.Tag.request.flowYear = $year
            $next = Invoke-Bridge $window.Tag.request
            $window.Tag.payload = $next
            Set-ReportViewText $window $next.text
            if ($window.Tag.userAI) { $window.Tag.userAI.status.Text = '已切换年份，可生成该年的 AI 解读。' }
            $sectionTitle = if ($window.Tag.request.action -eq 'userReport') { "【${year}年值得关注的事】" } else { '【所选流年】' }
            Scroll-ReportViewTo $window $sectionTitle
        } catch { $status.Text = $_.Exception.Message }
        finally { $window.UseWaitCursor = $false }
    })
    $basisButton.Add_Click({ Show-IntegratedEvidence ($this.FindForm()) '' })
    $copy.Add_Click({
        try { [Windows.Forms.Clipboard]::SetText($this.FindForm().Tag.payload.text) } catch { }
    })
    $view.Tag.box.Add_MouseUp({
        param($sender, $eventArgs)
        if ($eventArgs.Button -ne 'Left' -or $sender.SelectionLength -gt 0) { return }
        $text = $sender.Text
        $index = $sender.GetCharIndexFromPosition($eventArgs.Location)
        # The reference may wrap in the viewer. Resolve against the text range.
        foreach ($match in [regex]::Matches($text, '\[依据 (\d+)\]')) {
            if ($index -ge $match.Index -and $index -lt ($match.Index + $match.Length)) {
                Show-IntegratedEvidence ($sender.FindForm()) $match.Groups[1].Value
                break
            }
        }
    })
    $view.AcceptButton = $switchYear
    if ($VerifyControls) {
        try {
            $fields = $view.Tag.userAI
            $providers = @($fields.provider.Items)
            $fields.provider.SelectedIndex = 1
            return @{ providers = $providers; keyMasked = $fields.key.UseSystemPasswordChar; status = $fields.status.Text }
        } finally { $view.Dispose() }
    }
    try { [void]$view.ShowDialog($form) } finally { $view.Dispose() }
}

$reportSchoolMenu = [Windows.Forms.ContextMenuStrip]::new()
$integratedReportItem = $reportSchoolMenu.Items.Add('枢元综合解读')
[void]$reportSchoolMenu.Items.Add([Windows.Forms.ToolStripSeparator]::new())
$zipingReportItem = $reportSchoolMenu.Items.Add('子平格局派')
$supportReportItem = $reportSchoolMenu.Items.Add('扶抑派')
$climateReportItem = $reportSchoolMenu.Items.Add('调候派')
$blindReportItem = $reportSchoolMenu.Items.Add('盲派（段氏思路）')
$integratedReportItem.Add_Click({ Open-IntegratedReport })
$userReportButton.Add_Click({
    if (!$state.chart -or !$state.board) { $status.Text = '请先排盘，再打开命盘解读报告。'; return }
    try { Open-IntegratedReport -UserFacing } catch { $status.Text = $_.Exception.Message }
})
$zipingReportItem.Add_Click({ Open-FullReport })
$supportReportItem.Add_Click({ Open-FullReport -School support })
$climateReportItem.Add_Click({ Open-FullReport -School climate })
$blindReportItem.Add_Click({ Open-FullReport -School blind })
$reportButton.Add_Click({
    $reportSchoolMenu.Show($reportButton, [Drawing.Point]::new(0, $reportButton.Height))
})
function Open-PatternCompare([switch]$VerifyOnly) {
    if (!$state.chart -or !$state.board) { return }
    $result = Invoke-Bridge @{ action = 'patternMethods'; pillars = $state.board.pillars }
    $lines = @('取格两法对照', '')
    $lines += '两法并列呈现，不投票、不合并。分歧时须依所据注家取舍，程序不代为裁定。'
    $lines += ''
    switch ($result.status) {
        'agree' { $lines += '【结论】两法取格相同：' + $result.methods[0].pattern }
        'diverge' { $lines += '【结论】两法取格不同，见下。' }
        default { $lines += '【结论】' + $result.status }
    }
    $lines += ''
    foreach ($method in $result.methods) {
        $lines += '── ' + $method.label
        $lines += '取格：' + $method.pattern
        $lines += '依据：' + $method.basis
        if ($method.derivation) {
            $lines += '性质：' + $method.derivationNote
        }
        $lines += '原文：《' + $method.source.book + '》〈' + $method.source.chapter + '〉'
        $lines += '      ' + $method.quote
        $lines += '回查：' + $method.source.url
        $lines += ''
    }
    if ($result.ranking) {
        $lines += '── 根气排序（第二法所据）'
        foreach ($item in $result.ranking) {
            $lines += ('  {0}  {1}  根在：{2}' -f $item.tenGod, $item.score, ($item.places -join '、'))
        }
        $lines += ''
    }
    $lines += $result.note
    $text = $lines -join [Environment]::NewLine
    if ($VerifyOnly) { return $text }
    $dialog = Show-TextDialog '枢元 · 取格两法对照' $text 820 620
    try { [void]$dialog.ShowDialog($form) }
    catch { $status.Text = $_.Exception.Message }
    finally { $dialog.Dispose() }
}
$compareButton.Add_Click({ Open-PatternCompare })
function Open-PatternRank([switch]$VerifyOnly) {
    if (!$state.chart -or !$state.board) { return }
    $step = Invoke-Bridge @{ action = 'patternRank'; pillars = $state.board.pillars; dayInMonth = $state.board.dayInMonth }
    if (!$step) { $status.Text = '格局高低未返回结果。'; return }
    $rank = $step.result
    $lines = @('格局高低', '')
    $lines += '依据《子平真诠》〈论用神格局高低〉：「然其理之大纲，亦在有情无情、有力无力之间而已。」'
    $lines += '本节只判四类事实，不折分数、不作吉凶断语；原文自谓「此特大略而已」。'
    $lines += '高低与成败不同轴：成败答「格成立否」，高低答「既成之格气象厚薄」，两节结论不得互相顶替。'
    $lines += ''
    if ($rank.status -ne 'judged') {
        if ($rank.formationStatus -in @('formed', 'rescued')) {
            if ($rank.formationStatus -eq 'rescued') { $lines += '【结论】败中有救应；高低未定。' }
            else { $lines += '【结论】格局已成；高低未定。' }
            if ($rank.basis) { $lines += '依据：' + $rank.basis }
            if ($rank.li -and $rank.li.items) {
                $lines += ''
                $lines += '── 有力三事（逐项列事实，不把程序权重当古法阈值）'
                foreach ($row in $rank.li.items) {
                    $mark = if ($row.ok) { '有支持事实' } else { '待核/未满足' }
                    $lines += ('  [{0}] {1}：{2}' -f $mark, $row.item, $row.detail)
                }
            }
            if ($rank.qing) { $lines += ''; $lines += '有情线索：' + $rank.qing.detail }
            if ($rank.wuQing) { $lines += '无情线索：' + $rank.wuQing.detail }
            if ($rank.wuLi) { $lines += '无力线索：' + $rank.wuLi.detail }
            $lines += ''
            $lines += '说明：高低未定不等于低格；现有依据不足以按原文例式评为高、次或低。'
        }
        else {
            $reasonText = if ($rank.reason) { $rank.reason } else { '成败状态未定，暂不评高低。' }
            $lines += '【结论】' + $reasonText
            if ($rank.formationLabel) { $lines += '当前成败状态：' + $rank.formationLabel }
            if ($rank.blockingReasons -and $rank.blockingReasons.Count -gt 0) {
                $lines += ''
                $lines += '【具体待核项】'
                foreach ($item in $rank.blockingReasons) { $lines += '  · ' + $item }
            }
            if ($rank.formationEvidenceType) { $lines += '判定依据状态：' + $rank.formationEvidenceType }
            $lines += ''
            $lines += '说明：成败未定不等于格局低，也不等于无格；须先解决上述成败待核项，再评高低。'
        }
        if ($rank.quote) {
            $lines += ''
            $lines += '── 原文依据（仅为所据篇章，不代表本盘已符合该等级）'
            $lines += '  ' + $rank.quote
        }
        if ($rank.quotes) {
            $lines += '  最高例：' + $rank.quotes.highest
            $lines += '  次者例：' + $rank.quotes.second
            $lines += '  低者例：' + $rank.quotes.lowest
            $lines += '  原文按语：' + $rank.quotes.caveat
        }
        if ($rank.source) { $lines += '出处：《' + $rank.source.book + '》〈' + $rank.source.chapter + '〉 ' + $rank.source.url }
        if ($rank.limitations -and $rank.limitations.Count -gt 0) {
            $lines += ''
            $lines += '── 判定限制'
            foreach ($item in $rank.limitations) { $lines += '  · ' + $item }
        }
    }
    else {
        if ($rank.assessmentNature -eq 'provisional_program_mapping') {
            $lines += '【口径状态】程序按篇中例证作暂定归纳，尚无独立命例校准；此等级不是古籍明定的通用算法。'
            $lines += ''
        }
        $lines += '【结论】' + $rank.label + '（' + $rank.family + '类）'
        $lines += '依据：' + $rank.basis
        $lines += ''
        $lines += '── 有力三事（原文两例皆举三事俱备，此为本版归纳，原文未立通则）'
        foreach ($row in $rank.li.items) {
            $mark = if ($row.ok) { '备' } else { '缺' }
            $lines += ('  [{0}] {1}：{2}' -f $mark, $row.item, $row.detail)
        }
        $lines += ''
        if ($rank.qing) {
            $qingTitle = if ($rank.qing.status -in @('candidate','undetermined')) { '── 有情线索待核' } else { '── 有情' }
            $lines += $qingTitle
            $lines += '  ' + $rank.qing.detail
            if ($rank.qing.source) {
                $lines += '  组合依据：《' + $rank.qing.source.book + '》〈' + $rank.qing.source.chapter + '〉 ' + $rank.qing.source.url
                if ($rank.qing.quote) { $lines += '  对应原文：' + $rank.qing.quote }
            }
            if ($rank.qing.weaker) { $lines += '  按：原文谓「正官佩印，不如透财」，此条之情次于财生。' }
        }
        if ($rank.wuQing) {
            $wuQingTitle = if ($rank.wuQing.status -in @('candidate','undetermined')) { '── 无情线索待核' } else { '── 无情' }
            $lines += $wuQingTitle
            $lines += '  ' + $rank.wuQing.detail
        }
        if ($rank.wuLi) {
            $wuLiTitle = if ($rank.wuLi.status -in @('candidate','undetermined')) { '── 无力线索待核' } else { '── 无力' }
            $lines += $wuLiTitle
            $lines += '  ' + $rank.wuLi.detail
        }
        $lines += ''
        $lines += '── 原文'
        $lines += '  ' + $rank.quotes.thesis
        $lines += '  最高：' + $rank.quotes.highest
        $lines += '  次者：' + $rank.quotes.second
        $lines += '  低者：' + $rank.quotes.lowest
        $lines += '  按语：' + $rank.quotes.caveat
        $lines += ''
        $lines += '出处：《' + $rank.source.book + '》〈' + $rank.source.chapter + '〉 ' + $rank.source.url
        $lines += ''
        $lines += '── 限制'
        foreach ($item in $rank.limitations) { $lines += '  · ' + $item }
    }
    if ($step.articleLines) { $lines += ''; $lines += @($step.articleLines) }
    if ($step.rescueScope -and $step.rescueScope.status -eq 'local_only') {
        $lines += ''; $lines += '已核实局部救应。格局高低依整盘成败评定。'
    }
    if ($step.alternativeLines) {
        $lines += ''; $lines += '【其他格局的分来源成败与高低】'
        $lines += @($step.alternativeLines)
    }
    $text = $lines -join [Environment]::NewLine
    if ($VerifyOnly) { return $text }
    $dialog = Show-TextDialog '枢元 · 格局高低' $text 820 620
    try { [void]$dialog.ShowDialog($form) }
    catch { $status.Text = $_.Exception.Message }
    finally { $dialog.Dispose() }
}
$rankButton.Add_Click({ Open-PatternRank })
$relationsCard = Add-ChartCard $basicLayout '天干地支关系' $relationsGrid 0 1
$basicLayout.SetColumnSpan($relationsCard,2)

$infoPage = $infoGrid.Parent
$infoLayout = New-WorkspaceGrid $infoPage @(100) @(65,35)
$null = Add-ChartCard $infoLayout '基本信息' $infoGrid 0 0
$null = Add-ChartCard $infoLayout '五行旺衰与称骨' $studyGrid 0 1

$professionalPage = Add-WorkspacePage '专业细盘'
$professionalLayout = New-WorkspaceGrid $professionalPage @(60,40) @(100)
$professionalPillarCard = Add-ChartCard $professionalLayout '本命四柱与神煞' $null 0 0
$luckTabs = [Windows.Forms.TabControl]::new()
$luckTabs.Dock = 'Fill'
foreach ($grid in @($luckGrid,$yearGrid,$monthGrid,$dayGrid,$hourGrid,$shenshaGrid)) {
    $page = $grid.Parent
    $tabs.TabPages.Remove($page)
    $luckTabs.TabPages.Add($page)
}

$flowStack = [Windows.Forms.FlowLayoutPanel]::new()
$flowStack.Dock = 'Fill'
$flowStack.FlowDirection = 'TopDown'
$flowStack.WrapContents = $false
$flowStack.AutoScroll = $true
$flowStack.BackColor = [Drawing.Color]::White
$flowBands = @()

function Add-FlowBand($caption, $grid, $activate) {
    $row = [Windows.Forms.TableLayoutPanel]::new()
    $row.ColumnCount = 2
    $row.RowCount = 1
    $row.Height = 92
    $row.Margin = [Windows.Forms.Padding]::new(0,0,0,4)
    [void]$row.ColumnStyles.Add([Windows.Forms.ColumnStyle]::new('Absolute',50))
    [void]$row.ColumnStyles.Add([Windows.Forms.ColumnStyle]::new('Percent',100))
    $label = [Windows.Forms.Label]::new()
    $label.Text = $caption
    $label.TextAlign = 'MiddleCenter'
    $label.Dock = 'Fill'
    $items = [Windows.Forms.FlowLayoutPanel]::new()
    $items.Dock = 'Fill'
    $items.Margin = [Windows.Forms.Padding]::new(0)
    $items.WrapContents = $false
    $items.AutoScroll = $true
    $row.Controls.Add($label,0,0)
    $row.Controls.Add($items,1,0)
    $flowStack.Controls.Add($row)
    return @{ Grid=$grid; Items=$items; Activate=$activate }
}
$flowBands += Add-FlowBand '大运' $luckGrid { Show-LuckYears; Open-FlowMonths }
$flowBands += Add-FlowBand '流年' $yearGrid { Open-FlowMonths }
$flowBands += Add-FlowBand '流月' $monthGrid { Open-FlowDays }
$flowBands += Add-FlowBand '流日' $dayGrid { Open-FlowHours }
$flowBands += Add-FlowBand '流时' $hourGrid { $state.explicitFlowHour = $true }

function Get-SelectedTransitShensha {
    if (!$state.board) { return }
    $periods = @(
        Get-CurrentTimelinePeriods
        if ($state.explicitFlowMonth -and $monthGrid.CurrentRow) {
            $monthPair = [string]$monthGrid.CurrentRow.Cells[1].Value
            @{kind='month'; pair=$monthPair}
            if ($state.explicitFlowDay -and $dayGrid.CurrentRow) {
                @{kind='day'; pair=[string]$dayGrid.CurrentRow.Cells[1].Value; month=$monthPair}
                if ($state.explicitFlowHour -and $hourGrid.CurrentRow) {
                    @{kind='hour'; pair=[string]$hourGrid.CurrentRow.Cells[2].Value; effectiveDay=[string]$hourGrid.CurrentRow.Cells[3].Value}
                }
            }
        }
    )
    if (!$periods.Count) { return }
    $birthSex = if ($sex.SelectedIndex -eq 0) { 'male' } elseif ($sex.SelectedIndex -eq 1) { 'female' }
    Invoke-Bridge @{action='transitShensha';pillars=$state.board.pillars;periods=$periods;sex=$birthSex}
}

function Open-TransitShensha {
    $hits = @(Get-SelectedTransitShensha)
    if (!$hits.Count) {
        [void][Windows.Forms.MessageBox]::Show($form,
            '当前选中的时段未命中已接入的神煞。可点选流月、流日或流时查看对应起查和命中。','岁运神煞')
        return
    }
    $entries = @(foreach ($hit in $hits) {
        $basis = switch ($hit.basis) {
            'yearPillar' { '原局年柱' }; 'flowMonth' { '节令月支' }; 'flowDayStem' { '实际流日干' }; default { '原局年支' }
        }
        $target = switch ($hit.targetField) { 'pillar' { '整柱' }; 'stem' { '天干' }; default { '地支' } }
        [pscustomobject]@{
            Tag=$hit
            Cells=@(
                @{Value=$hit.name}, @{Value=($hit.position + ' ' + $hit.period)},
                @{Value=($basis + ' ' + $hit.basisBranch + ' → ' + $target + ' ' + $hit.targetBranch)}
            )
        }
    })
    Show-ShenshaNotes $entries
}
$inspectTransit = [Windows.Forms.Button]::new()
$inspectTransit.Text = '查看所选岁运神煞与起查依据'
$inspectTransit.Height = 33
$inspectTransit.FlatStyle = 'Flat'
$inspectTransit.Add_Click({ try { Open-TransitShensha } catch { $status.Text = $_.Exception.Message } })
$flowStack.Controls.Add($inspectTransit)
$flowStack.Controls.SetChildIndex($inspectTransit,0)

$flowStack.Add_Resize({
    foreach ($row in $flowStack.Controls) { $row.Width = [Math]::Max(200,$flowStack.ClientSize.Width-22) }
})
foreach ($row in $flowStack.Controls) { $row.Width = [Math]::Max(200,$flowStack.ClientSize.Width-22) }
$professionalFlowCard = Add-ChartCard $professionalLayout '大运与流年' $flowStack 1 0

function Get-CurrentTimelinePeriods {
    if ($yearGrid.CurrentRow) { @{kind='year'; pair=[string]$yearGrid.CurrentRow.Cells[1].Value} }
    if ($luckGrid.CurrentRow) { @{kind='luck'; pair=[string]$luckGrid.CurrentRow.Cells[3].Value} }
}

function Resize-PillarDetailRows {
    $lineHeight = [Windows.Forms.TextRenderer]::MeasureText('甲',$fourGrid.Font).Height
    foreach ($row in $fourGrid.Rows) {
        $label = [string]$row.Cells[0].Value
        if ($label -in @('藏干','副星')) {
            $row.DefaultCellStyle.WrapMode = 'True'
            $row.DefaultCellStyle.Padding = [Windows.Forms.Padding]::new(3,6,3,6)
            $minHeight = 3*$lineHeight+18
        } elseif ($label -eq '神煞') {
            $row.DefaultCellStyle.Padding = [Windows.Forms.Padding]::new(3,5,3,5)
            $minHeight = 36
        } else { continue }
        $row.Height = [Math]::Max($minHeight,$row.GetPreferredHeight(
            $row.Index,[Windows.Forms.DataGridViewAutoSizeRowMode]::AllCellsExceptHeader,$true))
    }
}

function Get-ShenshaCondition($hit, [string]$yearLabel = '年支') {
    $basis = switch ($hit.basis) {
        'dayStem' { '日干' }; 'monthBranch' { '月支' }; 'monthStem' { '月干' }
        'yearStem' { '年干' }; 'yearPillar' { '年柱' }; 'dayPillar' { '日柱' }
        'hourPillar' { '时柱' }; 'stemSequence' { '柱序' }; default { $yearLabel }
    }
    $target = switch ($hit.targetField) { 'stem' { '天干' }; 'pillar' { '整柱' }; default { '地支' } }
    return ('{0} {1} → {2} {3}' -f $basis,$hit.basisBranch,$target,$hit.targetBranch)
}

function Get-GanzhiColor([string]$character) {
    if ($character.Length -ne 1) { return $ink }
    foreach ($element in $ganzhiElements.Keys) {
        if ($ganzhiElements[$element].Contains($character)) { return $diagramColors[$element] }
    }
    return $ink
}

function Write-FlowCard($sender, $event) {
    $graphics = $event.Graphics
    $card = $sender.Tag
    if (!$card.Lines) { return }
    $flags = [Windows.Forms.TextFormatFlags]'NoPadding, NoPrefix, HorizontalCenter, VerticalCenter, SingleLine'
    $lineHeight = [Math]::Max(18,[Windows.Forms.TextRenderer]::MeasureText('甲',$sender.Font).Height)
    $top = [int][Math]::Floor(($sender.ClientSize.Height - $card.Lines.Count*$lineHeight)/2)
    foreach ($line in $card.Lines) {
        if ($line -match '^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$') {
            $cellWidth = [Windows.Forms.TextRenderer]::MeasureText('甲',$sender.Font).Width
            $left = [int][Math]::Floor(($sender.ClientSize.Width - 2*$cellWidth)/2)
            for ($i=0; $i -lt 2; $i++) {
                $char = $line.Substring($i,1)
                $bounds = [Drawing.Rectangle]::new(($left+$i*$cellWidth),$top,$cellWidth,$lineHeight)
                [Windows.Forms.TextRenderer]::DrawText($graphics,$char,$sender.Font,$bounds,(Get-GanzhiColor $char),$flags)
            }
        } else {
            $bounds = [Drawing.Rectangle]::new(1,$top,($sender.ClientSize.Width-2),$lineHeight)
            [Windows.Forms.TextRenderer]::DrawText($graphics,$line,$sender.Font,$bounds,$ink,$flags)
        }
        $top += $lineHeight
    }
}

function Update-TimelinePillars {
    if (!$state.board -or !$fourGrid.Rows.Count) { return }
    $periods = @(Get-CurrentTimelinePeriods)
    $birthSex = if ($sex.SelectedIndex -eq 0) { 'male' } elseif ($sex.SelectedIndex -eq 1) { 'female' }
    $key = $birthSex + '|' + (($periods | ForEach-Object { $_.kind + ':' + $_.pair }) -join '|')
    if ($state.timelinePillarKey -ne $key) {
        $snapshot = @(Invoke-Bridge @{action='transitPillarDetails'; pillars=$state.board.pillars; periods=$periods; sex=$birthSex})
        for ($i=$shenshaGrid.Rows.Count-1; $i -ge 0; $i--) {
            if ($shenshaGrid.Rows[$i].Cells[1].Value -in @('流年','大运')) { $shenshaGrid.Rows.RemoveAt($i) }
        }
        foreach ($column in 5,6) {
            $kind = if ($column -eq 5) { 'year' } else { 'luck' }
            $selected = $snapshot | Where-Object kind -eq $kind | Select-Object -First 1
            $part = $selected.detail
            $label = $fourGrid.Columns[$column].HeaderText
            $hits = if ($part) { @($selected.shensha | Where-Object { $_ }) } else { @() }
            foreach ($row in $fourGrid.Rows) {
                $value = '—'
                if ($part) {
                    $value = switch ([string]$row.Cells[0].Value) {
                        '主星' { $part.tenGod }
                        '天干' { $selected.pair.Substring(0,1) }
                        '地支' { $selected.pair.Substring(1,1) }
                        '藏干' { $part.hiddenStems -join [Environment]::NewLine }
                        '副星' { $part.hiddenTenGods -join [Environment]::NewLine }
                        '十二长生' { $part.growth }
                        '自坐' { $part.selfSeat }
                        '空亡' { $part.void }
                        '纳音' { $part.naYin }
                        '神煞' { if ($hits.Count) { $hits.name -join [Environment]::NewLine } else { '未命中' } }
                    }
                } elseif ($selected.pair -eq '小运' -and $row.Cells[0].Value -eq '天干') { $value = '交运前' }
                $cell = $row.Cells[$column]
                $cell.Value = $value
                if ($row.Cells[0].Value -in @('天干','地支')) {
                    $color = Get-GanzhiColor ([string]$value)
                    $cell.Style.ForeColor = $color
                    $cell.Style.SelectionForeColor = $color
                }
            }
            foreach ($hit in $hits) {
                $index = $shenshaGrid.Rows.Add([object[]]@($hit.name,$label,(Get-ShenshaCondition $hit '原局年支'),$hit.source))
                $shenshaGrid.Rows[$index].Tag = $hit
            }
        }
        $state.timelinePillarKey = $key
    }
    Resize-PillarDetailRows
}

function Update-FlowBands {
    Update-TimelinePillars
    foreach ($band in $flowBands) {
        $items = $band.Items
        $grid = $band.Grid
        $scrollX = -$items.AutoScrollPosition.X
        $items.SuspendLayout()
        try {
            foreach ($control in @($items.Controls)) { $control.Dispose() }
            foreach ($row in $grid.Rows) {
                $button = [Windows.Forms.Button]::new()
                $button.Size = [Drawing.Size]::new(78,65)
                $button.Margin = [Windows.Forms.Padding]::new(1)
                $button.FlatStyle = 'Flat'
                $button.FlatAppearance.BorderColor = [Drawing.Color]::FromArgb(235,235,235)
                $values = @($row.Cells | ForEach-Object { [string]$_.Value })
                $caption = if ($grid -eq $luckGrid) { "$($values[1])`n$($values[0])`n$($values[3])" } elseif ($grid -eq $yearGrid) {
                    $values -join "`n"
                } elseif ($grid -eq $monthGrid) {
                    "$($values[0])`n$($values[2].Substring(5,5))`n$($values[1])"
                } elseif ($grid -eq $dayGrid) {
                    "$($values[0].Substring(5))`n$($values[2].Substring(0,5))`n$($values[1])"
                } else { "$($values[0])`n$($values[2])" }
                $button.BackColor = if ($row -eq $grid.CurrentRow) { [Drawing.Color]::FromArgb(242,237,226) } else { [Drawing.Color]::White }
                $button.AccessibleName = $caption -replace '\r?\n',' '
                $button.Tag = @{ Band=$band; Row=$row.Index; Lines=($caption -split '\r?\n') }
                $button.Add_Paint({param($sender,$event) Write-FlowCard $sender $event})
                $button.Add_Click({
                    param($sender,$event)
                    try {
                        $selection = $sender.Tag
                        $selectedGrid = $selection.Band.Grid
                        $selectedGrid.CurrentCell = $selectedGrid.Rows[$selection.Row].Cells[0]
                        if ($selectedGrid -eq $luckGrid) { $monthGrid.Rows.Clear() }
                        if ($selectedGrid -in @($luckGrid,$yearGrid)) { $dayGrid.Rows.Clear() }
                        if ($selectedGrid -in @($luckGrid,$yearGrid,$monthGrid)) { $hourGrid.Rows.Clear() }
                        & $selection.Band.Activate
                        Update-FlowBands
                    } catch { $status.Text = $_.Exception.Message }
                })
                $items.Controls.Add($button)
            }
        } finally { $items.ResumeLayout() }
        if ($scrollX) { $items.AutoScrollPosition = [Drawing.Point]::new($scrollX,0) }
    }
}


$notesPage = Add-WorkspacePage '断事笔记'
$notesLayout = New-WorkspaceGrid $notesPage @(60,40) @(56,44)
$notesPillarCard = Add-ChartCard $notesLayout '命盘' $null 0 0
$notesFlowCard = Add-ChartCard $notesLayout '大运与流年' $null 0 1
$noteCard = Add-ChartCard $notesLayout '命主反馈 · 本机笔记' $note 1 0
$notesLayout.SetRowSpan($noteCard,2)
$noteLabel.Visible = $false
$saveNote = [Windows.Forms.Button]::new()
$saveNote.Text = '保存命盘和笔记'
$saveNote.Dock = 'Bottom'
$saveNote.Height = 35
$saveNote.Add_Click({ Save-CurrentRecord })
$note.Parent.Controls.Add($saveNote)
$note.BringToFront()

foreach ($page in @($tabs.TabPages)) {
    if (!$page.Controls.Count) { $tabs.TabPages.Remove($page); $page.Dispose() }
}


$shenshaIndexPage = Add-WorkspacePage '神煞词典'
$indexSearchBar = [Windows.Forms.Panel]::new()
$indexSearchBar.Dock = 'Top'
$indexSearchBar.Height = 43
$indexSearch = [Windows.Forms.TextBox]::new()
$indexSearch.SetBounds(10,8,325,27)
$indexSearch.AccessibleName = '搜索神煞或古籍原文'
$indexSearchBar.Controls.Add($indexSearch)
$indexStatus = [Windows.Forms.Label]::new()
$indexStatus.SetBounds(350,10,390,23)
$indexSearchBar.Controls.Add($indexStatus)
$indexLayout = New-WorkspaceGrid $shenshaIndexPage @(43,57) @(100)
$indexList = [Windows.Forms.ListView]::new()
$indexList.View = 'Details'
$indexList.FullRowSelect = $true
$indexList.MultiSelect = $false
$indexList.HideSelection = $false
[void]$indexList.Columns.Add('原书篇目',155)
[void]$indexList.Columns.Add('书卷',106)
[void]$indexList.Columns.Add('核验状态',150)
$indexText = [Windows.Forms.TextBox]::new()
$indexText.Multiline = $true
$indexText.ReadOnly = $true
$indexText.ScrollBars = 'Vertical'
$indexText.BackColor = [Drawing.Color]::White
$indexText.Font = $readingFont
$indexText.AccessibleName = '神煞来源、查法状态和原文'
$null = Add-ChartCard $indexLayout '古籍篇目' $indexList 0 0
$null = Add-ChartCard $indexLayout '原文与核验状态' $indexText 1 0
$shenshaIndexPage.Controls.Add($indexSearchBar)

function Refresh-ShenshaIndex {
    $term = $indexSearch.Text.Trim()
    $indexText.Clear()
    $indexList.BeginUpdate()
    try {
        $indexList.Items.Clear()
        foreach ($item in @($state.shenshaIndex)) {
            if (!$item) { continue }
            if ($term -and !($item.title.Contains($term) -or $item.active.Contains($term) -or $item.aliases.Contains($term) -or $item.searchText.Contains($term) -or $item.passage.Contains($term))) { continue }
            $line = [Windows.Forms.ListViewItem]::new($item.title)
            [void]$line.SubItems.Add($item.source)
            [void]$line.SubItems.Add($item.status)
            $line.Tag = $item
            [void]$indexList.Items.Add($line)
        }
        $indexStatus.Text = '命中篇目 ' + $indexList.Items.Count
    } finally { $indexList.EndUpdate() }
}
$indexSearch.Add_TextChanged({ Refresh-ShenshaIndex })
$indexList.Add_SelectedIndexChanged({
    if (!$indexList.SelectedItems.Count) { return }
    $item = $indexList.SelectedItems[0].Tag
    $existing = if ($item.active) { '已接入：' + $item.active } else { $item.status }
    $passage = $item.passage -replace '(?m)^\s*\{\{SK anchor\|([^}]+)\}\}','$1'
    $indexText.Text = @($item.source + ' · ' + $item.title,$existing,$item.aliases,$item.url,$passage) -join ([Environment]::NewLine*2)
})
function Open-ShenshaIndex {
    if (!$state.shenshaIndex) {
        $state.shenshaIndex = @(Invoke-Bridge @{action='shenshaIndex'})
        Refresh-ShenshaIndex
    }
    Select-Workspace '神煞词典'
}

$casePage = Add-WorkspacePage '命例库'
$caseBar = [Windows.Forms.Panel]::new()
$caseBar.Dock = 'Top'
$caseBar.Height = 43
$caseSearch = [Windows.Forms.TextBox]::new()
$caseSearch.SetBounds(10,8,260,27)
$caseSearch.AccessibleName = '搜索命例'
$caseBar.Controls.Add($caseSearch)
$caseKind = [Windows.Forms.ComboBox]::new()
$caseKind.SetBounds(280,8,150,27)
$caseKind.DropDownStyle = 'DropDownList'
[void]$caseKind.Items.Add('全部')
[void]$caseKind.Items.Add('古籍原载')
[void]$caseKind.Items.Add('公开实战')
$caseKind.SelectedIndex = 0
$caseBar.Controls.Add($caseKind)
$caseStatus = [Windows.Forms.Label]::new()
$caseStatus.SetBounds(442,10,420,23)
$caseBar.Controls.Add($caseStatus)
$caseLayout = New-WorkspaceGrid $casePage @(46,54) @(100)
$caseList = [Windows.Forms.ListView]::new()
$caseList.View = 'Details'
$caseList.FullRowSelect = $true
$caseList.MultiSelect = $false
$caseList.HideSelection = $false
[void]$caseList.Columns.Add('命例',150)
[void]$caseList.Columns.Add('所隶篇题',110)
[void]$caseList.Columns.Add('原载格名',96)
[void]$caseList.Columns.Add('来源',120)
$null = Add-ChartCard $caseLayout '命例' $caseList 0 0
$caseText = [Windows.Forms.TextBox]::new()
$caseText.Multiline = $true
$caseText.ReadOnly = $true
$caseText.ScrollBars = 'Vertical'
$caseText.BackColor = [Drawing.Color]::White
$caseText.Font = $readingFont
$caseText.AccessibleName = '命例原文与回放结果'
$caseCard = [Windows.Forms.Panel]::new()
$caseCard.Dock = 'Fill'
$caseCard.Margin = [Windows.Forms.Padding]::new(6)
$caseCard.BorderStyle = 'FixedSingle'
$caseHeading = [Windows.Forms.Label]::new()
$caseHeading.Text = '原文与回放'
$caseHeading.Dock = 'Top'
$caseHeading.Height = 31
$caseHeading.TextAlign = 'MiddleCenter'
$caseHeading.BackColor = [Drawing.Color]::FromArgb(247,247,247)
$caseActions = [Windows.Forms.TableLayoutPanel]::new()
$caseActions.Dock = 'Bottom'
$caseActions.Height = 34
$caseActions.ColumnCount = 3
$caseActions.RowCount = 1
foreach ($weight in @(34,33,33)) {
    [void]$caseActions.ColumnStyles.Add([Windows.Forms.ColumnStyle]::new('Percent',$weight))
}
[void]$caseActions.RowStyles.Add([Windows.Forms.RowStyle]::new('Percent',100))
$caseReplay = [Windows.Forms.Button]::new()
$caseReplay.Text = '回放比对'
$caseBlind = [Windows.Forms.Button]::new()
$caseBlind.Text = '盲测输入'
$caseMark = [Windows.Forms.Button]::new()
$caseMark.Text = '登记待审反馈'
foreach ($item in @($caseReplay,$caseBlind,$caseMark)) {
    $item.Dock = 'Fill'
    $item.Margin = [Windows.Forms.Padding]::new(2)
    [void]$caseActions.Controls.Add($item)
}
$caseText.Dock = 'Fill'
# 停靠按添加顺序生效：先标题、再按钮条、最后正文，正文才占中间。
$caseCard.Controls.Add($caseHeading)
$caseCard.Controls.Add($caseActions)
$caseCard.Controls.Add($caseText)
$caseLayout.Controls.Add($caseCard,1,0)
$casePage.Controls.Add($caseBar)

function Get-CaseSelection {
    if (!$caseList.SelectedItems.Count) { return $null }
    return $caseList.SelectedItems[0].Tag
}

function Refresh-CaseList {
    $term = $caseSearch.Text.Trim()
    $kind = [string]$caseKind.SelectedItem
    $caseList.BeginUpdate()
    try {
        $caseList.Items.Clear()
        foreach ($item in @($state.cases)) {
            if (!$item) { continue }
            if ($kind -eq '古籍原载' -and $item.category -ne 'classical_original') { continue }
            if ($kind -eq '公开实战' -and $item.category -ne 'public_practice') { continue }
            if ($term) {
                $hay = @($item.label,[string]$item.recorded.pattern,[string]$item.recorded.chapterTopic,[string]$item.source.book,[string]$item.source.quote) -join ' '
                if (!$hay.Contains($term)) { continue }
            }
            $line = [Windows.Forms.ListViewItem]::new([string]$item.label)
            [void]$line.SubItems.Add([string]$item.recorded.chapterTopic)
            [void]$line.SubItems.Add([string]$item.recorded.pattern)
            [void]$line.SubItems.Add([string]$item.source.book)
            $line.Tag = $item
            [void]$caseList.Items.Add($line)
        }
        $caseStatus.Text = '共 ' + @($state.cases).Count + ' 例，当前显示 ' + $caseList.Items.Count
    } finally { $caseList.EndUpdate() }
}

function Format-CaseDetail($item) {
    $lines = @(
        [string]$item.label,
        '四柱：' + (@('year','month','day','hour') | ForEach-Object {
            $p = $item.pillars.$_
            if ($p) { $p.stem + $p.branch } else { '—' }
        }) -join ' ',
        '来源：《' + $item.source.book + '》〈' + $item.source.chapter + '〉',
        '回查：' + $item.source.url,
        '',
        '── 原文',
        [string]$item.source.quote,
        '',
        '── 本库登记'
    )
    $lines += '所隶篇题：' + [string]$item.recorded.chapterTopic
    $lines += '原载格名：' + [string]$item.recorded.pattern
    $lines += '取法：' + [string]$item.recorded.school
    if ($item.recorded.attributionNote) { $lines += '性质：' + [string]$item.recorded.attributionNote }
    $lines += '可信度：' + [string]$item.trust
    if ($item.isRealPerson -eq $false) { $lines += '注意：本条不是真实人物命例，不得当作实战例引用。' }
    return $lines -join [Environment]::NewLine
}

function Open-CaseLibrary {
    if (!$state.cases) {
        $state.cases = @(Invoke-Bridge @{ action = 'cases' })
        Refresh-CaseList
    }
    Select-Workspace '命例库'
}
$caseSearch.Add_TextChanged({ Refresh-CaseList })
$caseKind.Add_SelectedIndexChanged({ Refresh-CaseList })
$caseList.Add_SelectedIndexChanged({
    $item = Get-CaseSelection
    if (!$item) { return }
    $caseText.Text = Format-CaseDetail $item
})
$caseReplay.Add_Click({
    $item = Get-CaseSelection
    if (!$item) { $status.Text = '请先选一条命例。'; return }
    try {
        $result = Invoke-Bridge @{ action = 'caseReplay'; id = $item.id }
        $lines = @($caseText.Text, '', ('─' * 28), '── 回放比对')
        if ($result.status -ne 'ok') {
            $lines += '不可回放：' + [string]$result.reason
        } else {
            $verdict = switch ($result.verdict) {
                'agree' { '本库算法与所登记格名一致' }
                'differ' { '本库算法与所登记格名不同' }
                'differ_by_change' { '本库判为变格，与所登记格名不同' }
                default { '无法比对（' + [string]$result.verdict + '）' }
            }
            $lines += '结论：' + $verdict
            $lines += '本库取格：' + [string]$result.resolved.pattern
            if ($result.resolved.basis) { $lines += '取格依据：' + [string]$result.resolved.basis }
            $lines += '比对性质：' + [string]$result.comparison.caveat
            if ($result.note) { $lines += [string]$result.note }
        }
        $caseText.Text = $lines -join [Environment]::NewLine
    } catch { $status.Text = $_.Exception.Message }
})
$caseBlind.Add_Click({
    $item = Get-CaseSelection
    if (!$item) { $status.Text = '请先选一条命例。'; return }
    try {
        $blind = Invoke-Bridge @{ action = 'caseBlind'; id = $item.id }
        if ($blind.status -eq 'unknown_case') { $status.Text = '命例不存在。'; return }
        $payload = $blind | ConvertTo-Json -Depth 8
        $dialog = Show-TextDialog ('枢元 · 盲测输入 · ' + [string]$blind.caseId) $payload 720 460
        try { [void]$dialog.ShowDialog($form) } finally { $dialog.Dispose() }
    } catch { $status.Text = $_.Exception.Message }
})
$caseMark.Add_Click({
    $item = Get-CaseSelection
    if (!$item) { $status.Text = '请先选一条命例。'; return }
    # 行首不能写「+」续行，故把整句先拼好再传。
    $prompt = '这条命例的取格，本库算法与所载格名是否一致？' + [Environment]::NewLine + '是 = 一致；否 = 不一致；取消 = 不作判断。'
    $verdict = [Windows.Forms.MessageBox]::Show($form, $prompt, '登记待审反馈', 'YesNoCancel')
    if ($verdict -eq 'Cancel') { return }
    try {
        $entry = @{
            caseId = $item.id
            verdict = if ($verdict -eq 'Yes') { 'agree' } else { 'differ' }
            by = 'personal-app'
        }
        $result = Invoke-Bridge @{ action = 'caseFeedback'; entry = $entry }
        if ($result.status -eq 'ok' -or $result.entry) {
            $status.Text = '已记入待审核区；未审核前不会改动规则与知识库。'
        } else {
            $status.Text = '登记失败：' + [string]$result.reason
        }
    } catch { $status.Text = $_.Exception.Message }
})

function Select-Workspace([string]$view) {
    $state.view = $view
    $showCycles = $view -in @('专业细盘','断事笔记')
    $fourGrid.Columns[5].Visible = $showCycles
    $fourGrid.Columns[6].Visible = $showCycles
    $editor.Visible = $view -eq '设置'
    $recordPanel.Visible = $view -eq '命盘档案'
    $tabs.Visible = !$editor.Visible -and !$recordPanel.Visible
    $candidate.Visible = $tabs.Visible -and @($state.boards).Count -gt 1
    $target = switch ($view) {
        '基本信息' { $infoPage }
        '基本排盘' { $basicPillarCard.Controls.Add($fourGrid); $fourGrid.BringToFront(); $basicPage }
        '专业细盘' { $professionalPillarCard.Controls.Add($fourGrid); $fourGrid.BringToFront(); $professionalFlowCard.Controls.Add($flowStack); $flowStack.BringToFront(); Update-FlowBands; $professionalPage }
        '断事笔记' { $notesPillarCard.Controls.Add($fourGrid); $fourGrid.BringToFront(); $notesFlowCard.Controls.Add($flowStack); $flowStack.BringToFront(); Update-FlowBands; $notesPage }
        '四柱图示' { $diagramPage }
        '古籍书库' { $libraryPage }
        '神煞词典' { $shenshaIndexPage }
        '命例库' { $casePage }
    }
    if ($target) { $tabs.SelectedTab = $target }
    foreach ($item in $navButtons.GetEnumerator()) {
        $item.Value.ForeColor = if ($item.Key -eq $view) { $gold } else { $navText }
    }
}

Add-Navigation '枢元 · 命盘档案' 32 { Select-Workspace '命盘档案' }
Add-Navigation '基本信息' 104 { Select-Workspace '基本信息' }
Add-Navigation '基本排盘' 159 { Select-Workspace '基本排盘' }
Add-Navigation '专业细盘' 214 { Select-Workspace '专业细盘' }
Add-Navigation '断事笔记' 269 { Select-Workspace '断事笔记' }
Add-Navigation '设置' 343 { Select-Workspace '设置' }
Add-Navigation '四柱图示' 416 { Select-Workspace '四柱图示' }
Add-Navigation '古籍书库' 471 { Select-Workspace '古籍书库' }
Add-Navigation '神煞词典' 526 { try { Open-ShenshaIndex } catch { $status.Text = $_.Exception.Message } }
Add-Navigation '命例库' 581 { try { Open-CaseLibrary } catch { $status.Text = $_.Exception.Message } }

function Set-ChartBanner($chart) {
    $bannerTitle.Text = if ($name.Text.Trim()) { $name.Text.Trim() } else { '枢元' }
    if (!$chart) { $bannerDates.Text = ''; return }
    $birth = Read-BirthFields
    $timeLabel = if ($unknownTime.Checked) { '时辰不详' } else { $birth.time }
    $dateLabel = '{0:0000}-{1:00}-{2:00}' -f $chart.solarDate.year,$chart.solarDate.month,$chart.solarDate.day
    $sexLabel = if ($sex.SelectedIndex -eq 0) { '（乾造）' } else { '（坤造）' }
    $lunarLabel = [string]$state.board.profile.lunarDate
    if ($state.board.pillars.hour) { $lunarLabel += ' ' + $state.board.pillars.hour.branch + '时' }
    $bannerDates.Text = "阴历  $lunarLabel  $sexLabel" + [Environment]::NewLine + "阳历  $dateLabel  $timeLabel"
}

function Get-Draft {
    if ($sex.SelectedIndex -lt 0) { throw '请选择性别，用于大运顺逆试算。' }
    if ($rule.SelectedIndex -lt 0) { throw '请选择试算换日规则。' }
    $birth = Read-BirthFields
    $longitude = $null
    if ($solarToggle.Checked) {
        if ($unknownTime.Checked) { throw '启用真太阳时需要出生钟表时间。' }
        $parsed = 0.0
        if (![double]::TryParse($longitudeBox.Text, [Globalization.NumberStyles]::Float,
                [cultureinfo]::InvariantCulture, [ref]$parsed) -or [double]::IsNaN($parsed) -or $parsed -lt -180 -or $parsed -gt 180) {
            throw '请输入有效经度，小数用点，例如 116.4。'
        }
        $longitude = $parsed
    }
    return @{
        name = $name.Text
        date = $birth.date
        time = $birth.time
        calendar = $birth.calendar
        leapMonth = $birth.leapMonth
        timeUnknown = $unknownTime.Checked
        longitude = $longitude
        sex = @('male','female')[$sex.SelectedIndex]
        rule = @('beijing-trial-23-v1','beijing-trial-midnight-v1')[$rule.SelectedIndex]
    }
}

function Show-Board($board) {
    $state.timelinePillarKey = $null
    $fourGrid.Rows.Clear()
    $luckGrid.Rows.Clear()
    $yearGrid.Rows.Clear()
    $monthGrid.Rows.Clear()
    $dayGrid.Rows.Clear()
    $hourGrid.Rows.Clear()
    $infoGrid.Rows.Clear()
    $shenshaGrid.Rows.Clear()
    $relationsGrid.Rows.Clear()
    $studyGrid.Rows.Clear()
    $classicsGrid.Rows.Clear()
    $state.relations = @()
    $state.diagramModel = $null
    Refresh-Diagram
    $state.board = $board
    if (!$board) { Update-FlowBands; return }
    if ($board.solarTime) { $solarDisplay.Text = '近似真太阳时 ' + $board.solarTime.at }
    $p = @($board.pillars.year,$board.pillars.month,$board.pillars.day,$board.pillars.hour)
    $details = @($board.details.year,$board.details.month,$board.details.day,$board.details.hour)
    $mainStars = @($details | ForEach-Object { if ($_) { $_.tenGod } else { '—' } })
    [void]$fourGrid.Rows.Add([object[]](@('主星') + $mainStars))
    foreach ($row in @(
        @{ Label = '天干'; Values = @($p | ForEach-Object { if ($_) { $_.stem } else { '—' } }) },
        @{ Label = '地支'; Values = @($p | ForEach-Object { if ($_) { $_.branch } else { '—' } }) }
    )) {
        $rowIndex = $fourGrid.Rows.Add([object[]](@($row.Label) + $row.Values))
        $fourGrid.Rows[$rowIndex].Height = 42
        $fourGrid.Rows[$rowIndex].DefaultCellStyle.Font = $script:pillarFont
        $fourGrid.Rows[$rowIndex].Cells[0].Style.Font = $font
        for ($column = 1; $column -le $row.Values.Count; $column++) {
            $color = Get-GanzhiColor $row.Values[$column-1]
            $cell = $fourGrid.Rows[$rowIndex].Cells[$column]
            $cell.Style.ForeColor = $color
            $cell.Style.SelectionForeColor = $color
        }
    }
    if ($board.details) {
        foreach ($field in @(
            @{ Key = 'hiddenStems'; Label = '藏干' },
            @{ Key = 'hiddenTenGods'; Label = '副星' },
            @{ Key = 'growth'; Label = '十二长生' },
            @{ Key = 'selfSeat'; Label = '自坐' }
            @{ Key = 'void'; Label = '空亡' },
            @{ Key = 'naYin'; Label = '纳音' }
        )) {
            $separator = if ($field.Key -in @('hiddenStems','hiddenTenGods')) { [Environment]::NewLine } else { ' · ' }
            $values = @($details | ForEach-Object { if ($_) { $_.($field.Key) -join $separator } else { '—' } })
            [void]$fourGrid.Rows.Add([object[]](@($field.Label) + $values))
        }
    }
    if ($board.profile) {
        $elements = $board.profile.elements
        if ($elements) {
            [void]$infoGrid.Rows.Add([object[]]@('日主',$elements.dayMaster))
            $visible = @('木','火','土','金','水') | ForEach-Object { $_ + ' ' + [string]$elements.visible.$_ }
            $withHidden = @('木','火','土','金','水') | ForEach-Object { $_ + ' ' + [string]$elements.withHidden.$_ }
            [void]$infoGrid.Rows.Add([object[]]@('五行个数',($visible -join '　')))
            [void]$infoGrid.Rows.Add([object[]]@('含藏干数',($withHidden -join '　')))
        }
        foreach ($field in @(
            @{ Key='lunarDate'; Label='农历' }, @{ Key='zodiac'; Label='农历生肖' },
            @{ Key='constellation'; Label='星座' }, @{ Key='mansion'; Label='星宿' },
            @{ Key='previousTerm'; Label='上一节' }, @{ Key='nextTerm'; Label='下一节' },
            @{ Key='fetalOrigin'; Label='胎元' }, @{ Key='fetalBreath'; Label='胎息' },
            @{ Key='lifePalace'; Label='命宫' }, @{ Key='bodyPalace'; Label='身宫' }
        )) {
            $value = $board.profile.($field.Key)
            if ($value) { [void]$infoGrid.Rows.Add([object[]]@($field.Label,$value)) }
        }
    }
    $analysis = Invoke-Bridge @{
        action='natalDetails'; pillars=$board.pillars; details=$board.details; boneInputs=$board.profile.boneInputs
        sex = if ($sex.SelectedIndex -eq 0) { 'male' } elseif ($sex.SelectedIndex -eq 1) { 'female' }
    }
    $study = $analysis.study
    if ($study) {
        $stages = @('木','火','土','金','水') | ForEach-Object { $_ + $study.stages.$_ }
        [void]$studyGrid.Rows.Add([object[]]@('月令状态',($stages -join '　')))
        $studyGrid.Rows[0].Tag = @{title='旺相休囚死'; body='四时月令口径。辰、未、戌、丑按所属季显示。'+[Environment]::NewLine+$study.seasonSource}
        [void]$studyGrid.Rows.Add([object[]]@('月支本气及十神',($study.monthBranch+'：'+$study.monthMainQi+' · '+$study.monthMainTenGod)))
        $exposed = @($study.exposedMonthStems | ForEach-Object { $_.stem + ' ' + $_.tenGod })
        $shown = if ($exposed.Count) { $exposed -join '　' } else { '未见透出' }
        [void]$studyGrid.Rows.Add([object[]]@('月令藏干透出',$shown))
        foreach ($entry in @($study.references)) {
            $line = $classicsGrid.Rows.Add([object[]]@($entry.book,$entry.chapter,$entry.reason))
            $classicsGrid.Rows[$line].Tag = @{title=$entry.book+' · '+$entry.chapter; body=$entry.reason+[Environment]::NewLine+$entry.url}
        }
    }
    $bone = $analysis.bone
    if ($bone) {
        $line = $studyGrid.Rows.Add([object[]]@('称骨',$bone.label))
        $studyGrid.Rows[$line].Tag = @{title='称骨歌'; body=$bone.verse+[Environment]::NewLine+$bone.source}
        $parts = $bone.parts
        [void]$studyGrid.Rows.Add([object[]]@('称骨分项',("年 {0} 钱　月 {1} 钱　日 {2} 钱　时 {3} 钱" -f $parts.year,$parts.month,$parts.day,$parts.hour)))
    }
    $state.diagramModel = $analysis.diagram
    $state.relations = $analysis.diagram.relations
    Refresh-Diagram

    foreach ($relation in @($state.relations)) {
        if (!$relation) { continue }
        $relationIndex = $relationsGrid.Rows.Add([object[]]@((Get-RelationLabel $relation),$relation.columns,$relation.characters))
        $relationsGrid.Rows[$relationIndex].Tag = $relation
    }
    $hits = $analysis.shensha
    $columnNames = @{year='年柱';month='月柱';day='日柱';hour='时柱'}
    foreach ($hit in @($hits)) {
        if (!$hit) { continue }
        $row = $shenshaGrid.Rows.Add([object[]]@($hit.name,$columnNames[$hit.position],(Get-ShenshaCondition $hit),$hit.source))
        $shenshaGrid.Rows[$row].Tag = $hit
    }
    $pillarHits = @(
        foreach ($position in @('year','month','day','hour')) {
            $labels = @($hits | Where-Object { $_.position -eq $position } | ForEach-Object { $_.name })
            if ($labels.Count) { $labels -join [Environment]::NewLine } else { '—' }
        }
    )
    $shenshaRow = $fourGrid.Rows.Add([object[]](@('神煞') + $pillarHits))
    $fourGrid.Rows[$shenshaRow].DefaultCellStyle.WrapMode = 'True'
    $fourGrid.Rows[$shenshaRow].DefaultCellStyle.Alignment = 'TopCenter'
    $fourGrid.Rows[$shenshaRow].DefaultCellStyle.ForeColor = $gold
    $luck = $board.luck
    if (!$luck -or $luck.status -ne 'ok') { Update-FlowBands; return }
    if ($luck.preLuck.Count) {
        [void]$luckGrid.Rows.Add([object[]]@('交运前', $luck.preLuck[0].year, $luck.preLuck[-1].year, '小运'))
    }
    foreach ($cycle in $luck.cycles) {
        [void]$luckGrid.Rows.Add([object[]]@(
            $cycle.startNominalAge, $cycle.startYear, $cycle.endYear, ($cycle.pillar.stem + $cycle.pillar.branch)
        ))
    }
    Select-InitialTimeline
    Update-FlowBands
    $direction = if ($luck.direction -eq 'forward') { '顺行' } else { '逆行' }
    if ($luck.startAtBeijingRange) {
        $from = $luck.startAtBeijingRange.earliest.Substring(0,16)
        $to = $luck.startAtBeijingRange.latest.Substring(0,16)
        $status.Text = "$direction　交运 $from 至 $to"
    } else {
        $status.Text = "$direction　交运 " + $luck.startAtBeijing.Substring(0,16)
    }
}

function Show-Chart($chart) {
    $state.chart = $chart
    $state.chartRule = $chart.ruleVersion
    $solarDisplay.Text = if ($chart.solarDate) {
        '公历 {0:0000}-{1:00}-{2:00} · 北京时间' -f $chart.solarDate.year,$chart.solarDate.month,$chart.solarDate.day
    } else { '' }
    $candidate.Items.Clear()
    $ambiguous = $chart.status -eq 'ambiguous_birth_time'
    $candidate.Visible = $ambiguous
    $state.boards = if ($ambiguous) { @($chart.candidates) } else { @($chart) }
    if ($ambiguous) {
        foreach ($board in $state.boards) {
            $endLabel = $board.birthTimeWindow.throughInclusive
            if ($board.birthTimeWindow.toExclusive) { $endLabel = $board.birthTimeWindow.toExclusive + ' 前' }
            [void]$candidate.Items.Add(('候选盘 {0}　{1}–{2}' -f ($candidate.Items.Count + 1),
                $board.birthTimeWindow.fromInclusive,$endLabel))
        }
        $candidate.SelectedIndex = 0
    } else { Show-Board $chart }
    if ($chart.timePrecision -eq 'unknown') { $status.Text = '时辰不详，时柱与起运留空。' }
    Set-ChartBanner $chart
    Select-Workspace '基本排盘'
}

function Show-LuckYears {
    $yearGrid.Rows.Clear()
    if (!$luckGrid.CurrentRow) { return }
    $start = [int]$luckGrid.CurrentRow.Cells[1].Value
    $end = [int]$luckGrid.CurrentRow.Cells[2].Value
    if ($start -lt 1 -or $end -lt $start) { return }
    $stems = '甲乙丙丁戊己庚辛壬癸'
    $branches = '子丑寅卯辰巳午未申酉戌亥'
    $selectedCycle = $state.board.luck.cycles | Where-Object { $_.startYear -eq $start } | Select-Object -First 1
    for ($year = $start; $year -le $end; $year++) {
        $pair = [string]$stems[($year - 4) % 10] + [string]$branches[($year - 4) % 12]
        $minor = $null
        if ($selectedCycle -and $selectedCycle.smallLuck) {
            $minor = $selectedCycle.smallLuck[$year - $start]
        } elseif ($state.board.luck.preLuck) {
            $minor = $state.board.luck.preLuck[$year - $start].pillar
        }
        $smallLabel = if ($minor) { $minor.stem + $minor.branch } else { '—' }
        [void]$yearGrid.Rows.Add([object[]]@($year,$pair,$smallLabel))
    }
}

function Select-InitialTimeline {
    $currentYear = (Get-Date).Year
    $period = $luckGrid.Rows | Where-Object {
        [int]$_.Cells[1].Value -le $currentYear -and [int]$_.Cells[2].Value -ge $currentYear
    } | Select-Object -First 1
    if (!$period) { $period = $luckGrid.Rows[0] }
    $luckGrid.CurrentCell = $period.Cells[0]
    Show-LuckYears
    $current = $yearGrid.Rows | Where-Object { [int]$_.Cells[0].Value -eq $currentYear } | Select-Object -First 1
    if (!$current -and $yearGrid.Rows.Count) { $current = $yearGrid.Rows[0] }
    if ($current) {
        $yearGrid.CurrentCell = $current.Cells[0]
        Open-FlowMonths
    }
}
function Get-SelectedLuckPillar {
    # 当前所选大运的干支，供流月/流日/流时算「与运的作用」。
    # 取不到就返回 $null，让下层标 missing，不拿别的运顶上。
    if (!$luckGrid.CurrentRow) { return $null }
    $pair = [string]$luckGrid.CurrentRow.Cells[3].Value
    if ($pair.Length -lt 2) { return $null }
    # 「交运前」那一行的干支列写的是「小运」，不是干支。
    # 照单传下去，下游拿「小」当干去查五行会抛错，而错会冒到 Show-Chart 上，
    # 报的还是别的控件的事——排查时完全看不出源头在流月表。
    if ('甲乙丙丁戊己庚辛壬癸'.IndexOf($pair[0]) -lt 0) { return $null }
    if ('子丑寅卯辰巳午未申酉戌亥'.IndexOf($pair[1]) -lt 0) { return $null }
    return $pair
}
function Format-LayerEffect($detail) {
    # 把 toLuck / toYear / toMonth / toDay 合成一格。
    # 缺层写「未给」，不写「无作用」——两者含义不同。
    if (!$detail) { return '—' }
    $parts = @()
    foreach ($spec in @(@{k='toLuck';n='运'},@{k='toYear';n='年'},@{k='toMonth';n='月'},@{k='toDay';n='日'})) {
        $value = $detail.($spec.k)
        if (!$value) { continue }
        if ($value.status -eq 'ok') { $parts += ('{0} {1}' -f $spec.n, $value.summary) }
        elseif ($value.status -like 'crosses_*_boundary') {
            $parts += ('{0} 交节跨界：{1}→{2}（{3}）' -f $spec.n,
                $value.beforePillar, $value.afterPillar, $value.boundaryAt)
        }
        elseif ($value.status -eq 'no_relation') { $parts += ('{0} 未见已判关系' -f $spec.n) }
        elseif ($value.status -eq 'invalid_input') { $parts += ('{0} 干支不辨' -f $spec.n) }
        elseif ($value.status -like 'no_*') { $parts += ('{0} 未给' -f $spec.n) }
    }
    if (!$parts.Count) { return '—' }
    return $parts -join '；'
}
function Open-FlowMonths {
    if (!$yearGrid.CurrentRow -or !$state.chartRule) { return }
    $state.flowYear = [int]$yearGrid.CurrentRow.Cells[0].Value
    $state.explicitFlowMonth = $false
    $state.explicitFlowDay = $false
    $state.explicitFlowHour = $false
    $monthGrid.Rows.Clear()
    $dayGrid.Rows.Clear()
    $hourGrid.Rows.Clear()
    $months = @(Invoke-Bridge @{ action='flowMonths'; year=$state.flowYear; rule=$state.chartRule })
    # 作用与触及须按本盘已判定的格局用神算，否则流月只剩干支表，不成「引动」。
    # 语境由 bridge 就地解出，此处只补上层干支（大运、流年），
    # 使流月与运、年之间的作用也算得出来——缺了这一层，流月就成孤立的一个月。
    $luckPair = Get-SelectedLuckPillar
    $analysis = if ($state.board) {
        Invoke-Bridge @{
            action='flowAnalysisMonths'; pillars=$state.board.pillars
            year=$state.flowYear; rule=$state.chartRule; luckPillar=$luckPair
        }
    } else { $null }
    $byPillar = @{}
    if ($analysis -and $analysis.status -eq 'ok') {
        foreach ($row in $analysis.months) { $byPillar[$row.beginsAt] = $row }
    }
    foreach ($item in $months) {
        $detail = $byPillar[$item.beginsAt]
        $effect = if ($detail) { $detail.toNatal.summary } else { '—' }
        $touch = if ($detail -and $detail.touch.status -eq 'ok') { $detail.touch.summary } else { '' }
        $layers = Format-LayerEffect $detail
        [void]$monthGrid.Rows.Add([object[]]@($item.name,$item.pillar,$item.beginsAt,$effect,$touch,$layers))
    }
    $luckTabs.SelectedTab = $monthGrid.Parent
}
function Open-FlowDays {
    if (!$monthGrid.CurrentRow -or !$state.chartRule) { return }
    $state.explicitFlowMonth = $true
    $state.explicitFlowDay = $false
    $state.explicitFlowHour = $false
    $dayGrid.Rows.Clear()
    $hourGrid.Rows.Clear()
    $analysis = $null
    $luckPair = Get-SelectedLuckPillar
    $monthPair = [string]$monthGrid.CurrentRow.Cells[1].Value
    if ($state.board) {
        $analysis = Invoke-Bridge @{
            action='flowAnalysisDays'; pillars=$state.board.pillars
            year=$state.flowYear; monthIndex=$monthGrid.CurrentRow.Index; rule=$state.chartRule
            luckPillar=$luckPair; monthPillar=$monthPair
        }
    }
    $byStart = @{}
    if ($analysis -and $analysis.status -eq 'ok') {
        foreach ($row in $analysis.days) { $byStart[$row.beginsAt] = $row }
    }
    foreach ($item in @(Invoke-Bridge @{
        action='flowDays'; year=$state.flowYear; monthIndex=$monthGrid.CurrentRow.Index; rule=$state.chartRule
    })) {
        $detail = $byStart[$item.beginsAt]
        $effect = if ($detail) { $detail.summary } else { '—' }
        $touch = if ($detail -and $detail.touch) { $detail.touch } else { '' }
        $layers = Format-LayerEffect $detail
        [void]$dayGrid.Rows.Add([object[]]@($item.date,$item.pillar,
            $item.beginsAt.Substring(11,8),$item.endsBefore,$effect,$touch,$layers))
    }
    $luckTabs.SelectedTab = $dayGrid.Parent
}
function Open-FlowHours {
    if (!$dayGrid.CurrentRow -or !$state.chartRule) { return }
    $state.explicitFlowDay = $true
    $state.explicitFlowHour = $false
    $hourGrid.Rows.Clear()
    $date = [string]$dayGrid.CurrentRow.Cells[0].Value
    $starts = $date + ' ' + [string]$dayGrid.CurrentRow.Cells[2].Value
    $ends = [string]$dayGrid.CurrentRow.Cells[3].Value
    $analysis = $null
    $luckPair = Get-SelectedLuckPillar
    $monthPair = [string]$monthGrid.CurrentRow.Cells[1].Value
    $dayPair = [string]$dayGrid.CurrentRow.Cells[1].Value
    if ($state.board) {
        $analysis = Invoke-Bridge @{
            action='flowAnalysisHours'; pillars=$state.board.pillars
            date=$date; rule=$state.chartRule
            luckPillar=$luckPair; monthPillar=$monthPair; dayPillar=$dayPair
        }
    }
    $byStart = @{}
    if ($analysis -and $analysis.status -eq 'ok') {
        foreach ($row in $analysis.hours) { $byStart[$row.beginsAt] = $row }
    }
    foreach ($item in @(Invoke-Bridge @{
        action='flowHours'; date=$date; rule=$state.chartRule; beginsAt=$starts; endsBefore=$ends
    })) {
        $detail = $byStart[$item.beginsAt]
        $effect = if ($detail) { $detail.summary } else { '—' }
        $touch = if ($detail -and $detail.touch) { $detail.touch } else { '' }
        $layers = Format-LayerEffect $detail
        [void]$hourGrid.Rows.Add([object[]]@($item.beginsAt.Substring(11,8),
            $item.endsBefore.Substring(11,8),$item.pillar,$item.dayPillar,$effect,$touch,$layers))
    }
    $luckTabs.SelectedTab = $hourGrid.Parent
}
$yearGrid.Add_CellDoubleClick({try { Open-FlowMonths } catch { $status.Text = $_.Exception.Message }})
$monthGrid.Add_CellDoubleClick({try { Open-FlowDays } catch { $status.Text = $_.Exception.Message }})
$dayGrid.Add_CellDoubleClick({try { Open-FlowHours } catch { $status.Text = $_.Exception.Message }})

$script:pillarFont = New-Object Drawing.Font('Microsoft YaHei UI', 22, [Drawing.FontStyle]::Bold)
$candidate.Add_SelectedIndexChanged({
    if ($candidate.SelectedIndex -ge 0) {
        Show-Board $state.boards[$candidate.SelectedIndex]
        if ($state.chart) { Set-ChartBanner $state.chart }
    }
})
$luckGrid.Add_SelectionChanged({ Show-LuckYears })
$fourGrid.Add_SizeChanged({ Resize-PillarDetailRows })
$luckGrid.Add_CellDoubleClick({ if ($luckGrid.CurrentRow) { $luckTabs.SelectedTab = $yearGrid.Parent } })
$form.KeyPreview = $true
$form.Add_KeyDown({
    param($sender,$event)
    if ($event.Control -and $event.KeyCode -eq 'S') {
        Save-CurrentRecord
        $event.SuppressKeyPress = $true
    }
})

function Show-Record($record) {
    $state.id = $record.id
    $name.Text = $record.input.name
    $calendarMode.SelectedIndex = [int]($record.input.calendar -eq 'lunar')
    $leapMonth.Checked = [bool]$record.input.leapMonth
    $values = $record.input.date -split '-'
    $clock = if ($record.input.timeUnknown) { '12:00' } else { $record.input.time }
    Set-BirthFields ([pscustomobject]@{Year=[int]$values[0];Month=[int]$values[1];Day=[int]$values[2]}) $clock
    $unknownTime.Checked = [bool]$record.input.timeUnknown
    $solarToggle.Checked = ($null -ne $record.input.longitude)
    $longitudeBox.Text = if ($solarToggle.Checked) { ([double]$record.input.longitude).ToString([cultureinfo]::InvariantCulture) } else { '' }
    $sex.SelectedIndex = [int]($record.input.sex -eq 'female')
    $rule.SelectedIndex = [int]($record.input.rule -eq 'beijing-trial-midnight-v1')
    $note.Text = $record.note
    Show-Chart $record.result
}

function Refresh-List {
    $state.loading = $true
    try {
        $history.Items.Clear()
        foreach ($item in @(Invoke-Bridge @{ action = 'list' })) {
            if (!$item -or !$item.name) { continue }
            if (!$search.Text -or $item.name.IndexOf($search.Text, [StringComparison]::OrdinalIgnoreCase) -ge 0) {
                [void]$history.Items.Add($item)
            }
        }
    } finally { $state.loading = $false }
}

function Reset-Form {
    $state.id = $null
    $name.Clear()
    $unknownTime.Checked = $false
    $solarToggle.Checked = $false
    $longitudeBox.Clear()
    $calendarMode.SelectedIndex = 0
    $solarDisplay.Text = ''
    Set-BirthFields ([datetime]::Today) '12:00'
    $sex.SelectedIndex = -1
    $rule.SelectedIndex = 0
    $candidate.Items.Clear()
    $candidate.Visible = $false
    Show-Board $null
    $note.Clear()
    $status.Text = '北京时间。可滚动或直接输入数字。'
    $state.chart = $null
    $state.boards = @()
    Set-ChartBanner $null
    Select-Workspace '设置'
}

$calculate.Add_Click({
    try {
        Show-Chart (Invoke-Bridge @{ action = 'calculate'; draft = (Get-Draft) })

    } catch { $status.Text = $_.Exception.Message }
})
function Save-CurrentRecord {
    $previousView = $state.view
    try {
        $saved = Invoke-Bridge @{ action = 'save'; id = $state.id; draft = (Get-Draft); note = $note.Text }
        Show-Record $saved
        Refresh-List
        $status.Text = '命盘和笔记已保存到本机。'
        if ($previousView -eq '断事笔记') { Select-Workspace $previousView }
    } catch { $status.Text = $_.Exception.Message }
}
$save.Add_Click({ Save-CurrentRecord })
$history.Add_SelectedIndexChanged({
    if ($state.loading -or !$history.SelectedItem) { return }
    try {
        Show-Record (Invoke-Bridge @{ action = 'load'; id = $history.SelectedItem.id })
        $status.Text = '已打开保存的命盘。'
    } catch { $status.Text = $_.Exception.Message }
})
$search.Add_TextChanged({ try { Refresh-List } catch { $status.Text = $_.Exception.Message } })
$new.Add_Click({ Reset-Form })
$example.Add_Click({
    Reset-Form
    $name.Text = '案例 1'
    Set-BirthFields ([datetime]'2023-06-15') '12:00'
    $sex.SelectedIndex = 0
    $status.Text = '已载入案例 1，点排盘查看。'
})
Reset-Form
Refresh-List

if ($SmokeTest) {
    if (!$StoragePath) { throw 'SmokeTest requires a separate storage path.' }
    $example.PerformClick()
    $rule.SelectedIndex = 0
    # Headless Windows sessions do not dispatch PerformClick to hidden controls.
    if ($name.Text -ne '案例 1') {
        $name.Text = '案例 1'
        Set-BirthFields ([datetime]'2023-06-15') '12:00'
        $sex.SelectedIndex = 0
    }
    Set-BirthFields ([datetime]'2024-01-31') '13:45:59'
    $birthMonth.Value = 2
    if ($birthDay.Value -ne 29 -or !$useSeconds.Checked -or (Read-BirthFields).time -ne '13:45:59') {
        throw 'Date wheel or second precision failed'
    }
    $birthYear.Value = 2023
    if ($birthDay.Value -ne 28) { throw 'Non-leap February wheel failed' }
    Set-BirthFields ([datetime]'2023-06-15') '12:00'
    if ((Read-BirthFields).time -ne '12:00' -or $birthSecond.Enabled) { throw 'Minute precision failed' }
    Initialize-Library
    if ($libraryRows.Items.Count -lt 43) { throw 'Library rows missing' }
    $archived = @(Invoke-Bridge @{action='classicsArchive';sourceId='sanming'})
    if ($archived.Count -gt 0) {
        if ($archived.Count -ne 12) { throw 'Archived volume list incomplete' }
        $textProbe = Invoke-Bridge @{action='readClassicsPage';sourceId='sanming';file=$archived[1].file}
        if (!$textProbe.Contains('oldid=') -or $textProbe.Length -lt 1000) { throw 'Offline original lookup failed' }
        Open-ArchivedSource ($state.library.sources | Where-Object id -eq 'sanming') -VerifyOnly
        $librarySchool.SelectedIndex = $librarySchool.Items.IndexOf('盲派')
        if ($libraryRows.Items.Count -ne 6) { throw 'Blind school filter is incorrect' }
        $blindLabels = @($libraryRows.Items | ForEach-Object { $_.SubItems[2].Text })
        if ($blindLabels -notcontains '主要参考 · 体系与理象' -or $blindLabels -notcontains '补充参考 · 版本与正文待核') {
            throw 'Blind source roles missing in the workbench'
        }
        $librarySchool.SelectedIndex = 0
        $librarySearch.Text = '金状元'
        if ($libraryRows.Items.Count -ne 2) { throw 'Parallel commentary search is incorrect' }
    }
    $draft = Get-Draft
    Open-ShenshaIndex
    if ($archived.Count -gt 0) {
        if ($indexList.Items.Count -lt 50 -or $tabs.SelectedTab -ne $shenshaIndexPage) { throw 'Shensha source index missing' }
        $indexSearch.Text = '截路'
        if (!$indexList.Items.Count -or !$indexList.Items[0].Tag.passage.Contains('截路')) { throw 'Shensha source search failed' }
    } elseif ($indexList.Items.Count -ne 0) { throw "Public archive index should be empty" }
    $indexSearch.Clear()
    $probe = Invoke-Bridge @{ action = 'calculate'; draft = $draft }
    Show-Chart $probe
    $actual = @(for ($col = 1; $col -le 4; $col++) {
        [string]$fourGrid.Rows[1].Cells[$col].Value + [string]$fourGrid.Rows[2].Cells[$col].Value
    })
    if (($actual -join ' ') -ne '癸卯 戊午 甲辰 庚午') { throw 'Wrong four pillars in grid' }
    if ($fourGrid.Rows.Count -ne 10 -or $luckGrid.Rows.Count -ne 11) { throw 'Detail or luck rows missing' }
    if ($classicsGrid.Rows.Count -ne 6 -or $studyGrid.Rows[3].Cells[1].Value -ne '3 两 9 钱' -or @($state.relations).Count -lt 4) { throw 'Incomplete study and diagram data' }
    Select-Workspace '专业细盘'
    if ($fourGrid.Parent -ne $professionalPillarCard -or $flowBands[0].Items.Controls.Count -ne 11 -or $flowBands[2].Items.Controls.Count -ne 12) { throw 'Professional board navigation or timeline is incomplete' }
    $luckGrid.CurrentCell = $luckGrid.Rows[1].Cells[0]
    Show-LuckYears
    $yearGrid.CurrentCell = $yearGrid.Rows[1].Cells[0]
    Update-TimelinePillars
    $hiddenRow = $fourGrid.Rows | Where-Object { $_.Cells[0].Value -eq '藏干' } | Select-Object -First 1
    $godsRow = $fourGrid.Rows | Where-Object { $_.Cells[0].Value -eq '副星' } | Select-Object -First 1
    $naYinRow = $fourGrid.Rows | Where-Object { $_.Cells[0].Value -eq '纳音' } | Select-Object -First 1
    if ($fourGrid.Rows[0].Cells[5].Value -ne '伤官' -or ($hiddenRow.Cells[5].Value -split '\r?\n').Count -ne 3 -or
        ($godsRow.Cells[5].Value -split '\r?\n').Count -ne 3 -or $naYinRow.Cells[6].Value -ne '沙中土') {
        throw 'Full transit columns did not refresh'
    }
    $minHeight = 3*[Windows.Forms.TextRenderer]::MeasureText('甲',$fourGrid.Font).Height+18
    if ($hiddenRow.Height -lt $minHeight -or $godsRow.Height -lt $minHeight) { throw 'Three-line rows lost display padding' }

    $yearStem = $fourGrid.Rows[1].Cells[5]
    $yearBranch = $fourGrid.Rows[2].Cells[5]
    if ($yearStem.Style.ForeColor.ToArgb() -ne $diagramColors['火'].ToArgb() -or
        $yearBranch.Style.ForeColor.ToArgb() -ne $diagramColors['土'].ToArgb()) {
        throw 'Transit cells do not use the natal five-element palette'
    }

    if ($inspectTransit.Parent -ne $flowStack) { throw 'Transit shensha entry point is missing' }
    $transitCheck = @(Invoke-Bridge @{
        action='transitShensha'; pillars=@{year=@{stem='甲';branch='子'}}
        periods=@(@{kind='year';pair='乙亥'});sex='male'
    })
    if (!($transitCheck | Where-Object name -eq '流年合驿马')) { throw 'Transit shensha bridge returned no annual horse combination' }

    if ((Open-MonthlyReading -VerifyOnly) -notmatch 'ziping-monthly-v1') { throw 'Monthly reading dialog did not render' }
    $readingProbe = Invoke-Bridge @{ action = 'baziReading'; schoolId = 'ziping-monthly'; pillars = $state.board.pillars }
    if ($readingButton.Parent -ne $readingActions -or $readingActions.Parent -ne $classicsCard -or $readingProbe.apiStatus -ne 'offline' -or $readingProbe.evidence[0].id -ne 'month-anchor') {
        throw 'Monthly reading entry or bridge failed'
    }
    $reportText = Open-FullReport -VerifyOnly
    $integration2026 = Open-IntegratedReport -VerifyOnly -Year 2026
    $integration2030 = Open-IntegratedReport -VerifyOnly -Year 2030
    $user2026 = Open-IntegratedReport -UserFacing -VerifyOnly -Year 2026
    $user2030 = Open-IntegratedReport -UserFacing -VerifyOnly -Year 2030
    $userAIControls = Open-IntegratedReport -UserFacing -VerifyControls -Year 2026
    if ($userAIControls.providers.Count -ne 2 -or !$userAIControls.keyMasked -or $userAIControls.status -notmatch 'DeepSeek') {
        throw 'User AI provider controls failed'
    }
    if ($userReportButton.Parent -ne $userReportCard -or $user2026.text -notmatch '【先看全盘】' -or
        $user2026.text -notmatch '【2026年值得关注的事】' -or $user2030.text -notmatch '【2030年值得关注的事】' -or
        $user2026.text -match '四派怎么看' -or $user2026.report.evidence.Count -ne $integration2026.report.evidence.Count) {
        throw 'User report entry, year switching or evidence failed'
    }
    if ($integratedReportItem.Text -ne '枢元综合解读' -or $integration2026.report.yearPillar -ne '丙午' -or
        $integration2030.report.yearPillar -ne '庚戌' -or $integration2026.text -notmatch '\[依据 1\]' -or
        !$integration2030.report.evidence.Count -or $integration2026.text -eq $integration2030.text) {
        throw 'Integrated report year switching or evidence failed'
    }
    $integrationProbe = New-ReportView $form 'integration probe' $integration2030.text 900 640
    try {
        $integrationProbe.Tag.payload = $integration2030
        $proof = Show-IntegratedEvidence $integrationProbe '1' -VerifyOnly
        if ($proof -notmatch '原局与排盘口径' -or $proof -notmatch '藏干') {
            throw 'Integrated report evidence viewer failed'
        }
    } finally { $integrationProbe.Dispose() }
    $supportText = Open-FullReport -VerifyOnly -School support
    if ($supportReportItem.Text -ne '扶抑派' -or $supportText -notmatch '扶抑派综合报告' -or
        $supportText -notmatch '扶抑喜忌' -or $supportText -notmatch '具体事项' -or $supportText -match '月令格局') {
        throw 'Independent support report did not render'
    }
    $climateText = Open-FullReport -VerifyOnly -School climate
    if ($climateReportItem.Text -ne '调候派' -or $climateText -notmatch '调候派综合报告' -or
        $climateText -notmatch '全盘寒暖燥湿' -or $climateText -notmatch '具体事项' -or $climateText -match '月令格局') {
        throw 'Independent climate report did not render'
    }
    $blindText = Open-FullReport -VerifyOnly -School blind
    if ($blindReportItem.Text -notmatch '盲派' -or $blindText -notmatch '盲派综合报告' -or
        $blindText -notmatch '宫位与宾主' -or $blindText -notmatch '做功路径与受制' -or $blindText -match '月令格局') {
        throw 'Independent blind report did not render'
    }
    if ($reportText -notmatch '月令格局' -or $reportText -notmatch '不确定性与待核实') {
        throw 'Full report did not render all required sections'
    }
    # 阅读视图只改排版、不改文字：分层后的纯文本须与报告逐行等价（只差行首缩进），
    # 且节标题、出处、限制三种层级都要真的被认出来，否则等于把报告压回一整段。
    $probeView = New-ReportView $form 'probe' $reportText 900 640
    $probeBox = $probeView.Tag.box
    $probeOrig = @($reportText -split "`r?`n" | ForEach-Object { $_.Trim() })
    $probeShown = @($probeBox.Text -split "`r?`n" | ForEach-Object { $_.Trim() })
    if ($probeOrig.Count -ne $probeShown.Count) { throw 'Report view dropped or added lines' }
    for ($probeIndex = 0; $probeIndex -lt $probeOrig.Count; $probeIndex++) {
        if ($probeOrig[$probeIndex] -ne $probeShown[$probeIndex]) { throw "Report view altered line $probeIndex" }
    }
    $kinds = @{}
    foreach ($line in ($reportText -split "`r?`n")) { $kinds[(Get-ReportLineKind $line)] = $true }
    foreach ($needed in @('section','bullet','source','limit')) {
        if (!$kinds.ContainsKey($needed)) { throw "Report view did not recognise the $needed layer" }
    }
    $probeView.Dispose()
    $compareText = Open-PatternCompare -VerifyOnly
    if ($compareText -notmatch '取格两法对照' -or $compareText -notmatch '月令藏干取格' -or $compareText -notmatch '通根取格') {
        throw 'Pattern comparison dialog did not render both methods'
    }
    # 格局高低须与成败并列可看，且须印出原文四句与限制，不得只给一个等第标签。
    $rankText = Open-PatternRank -VerifyOnly
    $rankHasUncertaintyPolicy = $rankText -match '程序按篇中例证作暂定归纳' -or $rankText -match '必须先由格局成败链确认 formed'
    if ($rankText -notmatch '格局高低' -or $rankText -notmatch '有情无情、有力无力' -or $rankText -notmatch '此特大略而已' -or $rankText -notmatch '不同轴' -or !$rankHasUncertaintyPolicy) {
        throw 'Pattern rank dialog did not render its source and limits'
    }
    foreach ($field in @('qing','wuQing','wuLi')) {
        $finding = $rank.$field
        if ($finding -and $finding.status -in @('candidate','undetermined')) {
            $expectedTitle = switch ($field) {
                'qing' { '有情线索待核' }
                'wuQing' { '无情线索待核' }
                'wuLi' { '无力线索待核' }
            }
            if ($rankText -notmatch [regex]::Escape($expectedTitle)) { throw "Pattern rank dialog presented $field candidate as a conclusion" }
        }
    }
    if ($rankText -match 'undefined') { throw 'Pattern rank dialog printed undefined' }
    # 报告第 11 节须真实使用大运与流年数据，不得停在 upstream_missing。
    if ($reportText -match '大运流年趋势】\(upstream_missing\)') {
        throw 'Report luck section stayed upstream_missing despite a chart with luck'
    }
    if ($reportText -notmatch '运') {
        throw 'Report luck section produced no transit rows'
    }
    # 无密钥时必须降级为本地报告，不得报错、不得空白。apiKey 显式传空串以脱离本机环境影响。
    $offlineReading = Invoke-Bridge @{
        action = 'reportReading'; pillars = $state.board.pillars; sex = 'male'
        cycles = @(); years = @(); apiKey = ''
    }
    if ($offlineReading.status -ne 'missing_key' -or !$offlineReading.localText) {
        throw 'Report reading did not degrade to local text without a key'
    }
    if ($offlineReading.localText -notmatch '大运流年趋势') {
        throw 'Local report text lost the luck section'
    }
    # 命例库：页面须能取到全部命例，且盲测输入不得夹带答案。
    $state.cases = @(Invoke-Bridge @{ action = 'cases' })
    $publicPreview = (Get-Content -Raw -Encoding UTF8 (Join-Path $PSScriptRoot '../../knowledge/cases/catalog.json') | ConvertFrom-Json).version -eq 'public-preview-v0.1.0'
    if ($publicPreview) {
        if ($state.cases.Count -ne 0) { throw 'Public preview must start with an empty case catalog' }
        Refresh-CaseList
        if ($caseList.Items.Count -ne 0) { throw 'Empty case list did not render correctly' }
    } else {
        if (@($state.cases).Count -lt 80) { throw 'Case library did not load' }
        Refresh-CaseList
        if ($caseList.Items.Count -ne @($state.cases).Count) { throw 'Case list did not render every case' }
        $caseSearch.Text = '薛相公'
        if ($caseList.Items.Count -ne 1) { throw 'Case search did not narrow to one case' }
        $caseSearch.Text = ''
        $caseList.Items[0].Selected = $true
        $caseList.Select()
        $detail = Format-CaseDetail $caseList.Items[0].Tag
        if ($detail -notmatch '原文' -or $detail -notmatch '所隶篇题') { throw 'Case detail is incomplete' }
        $blindProbe = Invoke-Bridge @{ action = 'caseBlind'; id = $caseList.Items[0].Tag.id }
        if ($blindProbe.recorded -or $blindProbe.analysis -or $blindProbe.recordedPattern) {
            throw 'Blind input leaked the answer'
        }
    }
    Select-Workspace '命例库'
    if ($casePage -ne $tabs.SelectedTab) { throw 'Case library page did not open' }
    Select-Workspace '断事笔记'
    if ($fourGrid.Parent -ne $notesPillarCard -or $note.Parent -eq $form) { throw 'Notes view is incomplete' }
    Select-Workspace '四柱图示'
    $form.PerformLayout()
    $diagramPage.PerformLayout()
    if (-not $state.diagramLines.Count -or $state.diagramLines[0].positions.Count -lt 2) { throw 'Missing relation diagram lines' }
    foreach ($mode in @('干支','流通','宫位','六亲')) {
        Select-DiagramMode $mode
        if (!$diagramDetail.Text) { throw "Diagram explanation missing for $mode" }
        $bitmap = [Drawing.Bitmap]::new($diagram.Width,$diagram.Height)
        try { $diagram.DrawToBitmap($bitmap,[Drawing.Rectangle]::new(0,0,$bitmap.Width,$bitmap.Height)) }
        finally { $bitmap.Dispose() }
    }
    $savedDiagramModel = $state.diagramModel
    $groupProbe = Invoke-Bridge @{
        action='natalDetails'; pillars=@{
            year=@{stem='甲';branch='申'}; month=@{stem='丙';branch='子'}
            day=@{stem='甲';branch='辰'}; hour=$null
        }
    }
    $state.diagramModel = $groupProbe.diagram
    Select-DiagramMode '干支'
    $groupBitmap = [Drawing.Bitmap]::new($diagram.Width,$diagram.Height)
    try {
        $graphics = [Drawing.Graphics]::FromImage($groupBitmap)
        $paint = [Windows.Forms.PaintEventArgs]::new($graphics,[Drawing.Rectangle]::new(0,0,$groupBitmap.Width,$groupBitmap.Height))
        try {
            $onPaint = [Windows.Forms.Panel].GetMethod('OnPaint',[Reflection.BindingFlags]'Instance,NonPublic')
            [void]$onPaint.Invoke($diagram,@($paint))
        } finally { $paint.Dispose(); $graphics.Dispose() }
        $hitArea = $state.diagramHitAreas | Where-Object { $_.Relation.label -eq '三合水局' } | Select-Object -First 1
        if (!$hitArea -or !(Get-GroupAnnotation $hitArea.Relation).Contains('年柱、月柱、日柱')) {
            throw ("Grouped diagram label: lines {0}; hits {1}; mode {2}; annotation {3}" -f ($state.diagramLines.label -join ","),($state.diagramHitAreas.Relation.label -join ","),$state.diagramMode, $(if($hitArea){Get-GroupAnnotation $hitArea.Relation}))
        }
    } finally {
        $groupBitmap.Dispose()
        $state.diagramModel = $savedDiagramModel
        Refresh-Diagram
    }

    Select-DiagramMode '宫位'
    $diagramPicker.SelectedIndex = 2
    if ($state.diagramPalace -ne 2 -or !$diagramDetail.Text.Contains('配偶')) { throw 'Palace selector did not update' }
    $diagramPicker.SelectedIndex = 1
    if (!$diagramDetail.Text.Contains('父母') -or !$diagramDetail.Text.Contains('参看兄弟') -or !$diagramDetail.Text.Contains('三命通会')) {
        throw 'Month-palace sources and alternate interpretation missing'
    }
    Select-DiagramMode '六亲'
    if ($state.diagramKin.name -ne '母亲' -or !$diagramDetail.Text.Contains('正印')) { throw 'Kinship selector did not update' }

    if ($relationsGrid.Rows.Count -lt 4) { throw 'Missing natal relations' }
    if ($shenshaGrid.Rows.Count -lt 1 -or !$shenshaGrid.Rows[0].Tag.source) { throw 'Missing sourced shensha hits' }
    $firstShensha = $shenshaGrid.Rows[0]
    $noteProbe = Invoke-Bridge @{action='shenshaAnnotation';hit=$firstShensha.Tag}
    $displayNote = Format-ShenshaExplanation $firstShensha $noteProbe
    if ((!$publicPreview -and !$noteProbe.passages.Count) -or !$displayNote.Contains('这盘怎么查') -or !$displayNote.Contains('如何理解')) {
        throw 'Detailed shensha commentary or original text missing'
    }

    if ($infoGrid.Rows[0].Cells[1].Value -ne '甲木') { throw 'Missing chart summary' }
    $luckGrid.CurrentCell = $luckGrid.Rows[1].Cells[0]
    Show-LuckYears
    if ($yearGrid.Rows.Count -ne 10 -or $yearGrid.Rows[0].Cells[1].Value -ne '丙午' -or $yearGrid.Rows[0].Cells[2].Value -ne '丙寅') { throw 'Wrong year drilldown' }
    $yearGrid.CurrentCell = $yearGrid.Rows[0].Cells[0]
    Open-FlowMonths
    if ($monthGrid.Rows.Count -ne 12 -or $monthGrid.Rows[0].Cells[1].Value -ne '庚寅') { throw 'Wrong month drilldown' }
    $monthGrid.CurrentCell = $monthGrid.Rows[0].Cells[0]
    Open-FlowDays
    if ($dayGrid.Rows.Count -lt 28) { throw 'Wrong day drilldown' }
    $dayGrid.CurrentCell = $dayGrid.Rows[0].Cells[0]
    Open-FlowHours
    $calendarProbe = @(Get-SelectedTransitShensha)
    if (!($calendarProbe | Where-Object { $_.position -eq '流月' -and $_.name -eq '月德日干索引' })) {
        throw 'Selected flow month did not reach the calendar reference'
    }
    if ($hourGrid.Rows.Count -lt 1 -or $hourGrid.Rows[0].Cells[0].Value -ne $dayGrid.CurrentRow.Cells[2].Value -or
        $hourGrid.Rows[$hourGrid.Rows.Count - 1].Cells[1].Value -ne $dayGrid.CurrentRow.Cells[3].Value.Substring(11,8)) {
        throw 'Hour drilldown exceeds the selected day segment'
    }
    $boundaryDraft = $draft.Clone()
    $boundaryDraft.date = '2024-02-04'
    $boundaryDraft.time = '16:27'
    $boundary = Invoke-Bridge @{ action = 'calculate'; draft = $boundaryDraft }
    Show-Chart $boundary
    if ($candidate.Items.Count -ne 2 -or $fourGrid.Rows[1].Cells[1].Value -ne '癸') { throw 'Missing candidate display' }
    $candidate.SelectedIndex = 1
    if ($fourGrid.Rows[1].Cells[1].Value -ne '甲') { throw 'Candidate switch failed' }
    $calendarMode.SelectedIndex = 1
    $leapMonth.Checked = $true
    Set-BirthFields ([pscustomobject]@{Year=2023;Month=2;Day=1}) '12:00'
    Show-Chart (Invoke-Bridge @{ action = 'calculate'; draft = (Get-Draft) })
    if (!$solarDisplay.Text.Contains('2023-03-22')) { throw 'Lunar wheel conversion failed' }
    $calendarMode.SelectedIndex = 0
    Set-BirthFields ([datetime]'2023-06-15') '00:15'
    $solarToggle.Checked = $true
    $longitudeBox.Text = '87.6'
    Show-Chart (Invoke-Bridge @{action='calculate'; draft=(Get-Draft)})
    if (!$solarDisplay.Text.Contains('2023-06-14')) { throw 'True solar time must cross the date here' }
    $solarToggle.Checked = $false
    $unknownTime.Checked = $true
    Show-Chart (Invoke-Bridge @{action='calculate'; draft=(Get-Draft)})
    if ($fourGrid.Rows[1].Cells[4].Value -ne '—' -or $luckGrid.Rows.Count -ne 0) { throw 'Unknown hour must remain blank' }
    $saved = Invoke-Bridge @{ action = 'save'; draft = $draft; note = '个人版笔记验证' }
    $loaded = Invoke-Bridge @{ action = 'load'; id = $saved.id }
    Show-Record $loaded
    $search.Text = '案例'
    Refresh-List
    if ($note.Text -ne '个人版笔记验证' -or $fourGrid.Rows[1].Cells[4].Value -ne '庚' -or $history.Items.Count -ne 1) {
        throw 'Saved record, search or note did not round-trip'
    }
    $updated = Invoke-Bridge @{ action = 'save'; id = $loaded.id; draft = $draft; note = '更新笔记' }
    if ($updated.id -ne $saved.id -or $updated.note -ne '更新笔记') { throw 'Note update failed' }
    'PASS: chart rendered, stored, reopened, searched, and updated'
    $form.Dispose()
    exit
}

[void]$form.ShowDialog()
$form.Dispose()
