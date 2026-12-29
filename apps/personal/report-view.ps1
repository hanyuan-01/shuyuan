# 子平综合报告的阅读视图。
# 只负责「把 reportToText 生成的纯文本按行首标记分层显示」，不生成、不改写任何报告内容：
# 报告文字与层级判断仍在 packages/bazi/report.mjs 与各节数据里，本文件只决定字号、行距、
# 缩进与留白。行首标记（【】〔〕── · 出处： 限制： 岁运：）本来就是报告自带的，故不需要
# 改动文本即可分层；未命中任何标记的行按正文处理，绝不丢行。

$ReportLineStyles = @{
    # sb/sa = 段前/段后（twips，1/20 磅）；sl = 行距（240 = 单倍）；li/fi = 左缩进/首行缩进
    section = @{ sb = 340; sa = 150; sl = 300; li = 0;    fi = 0;    fs = 34; color = 3; bold = $true;  rule = $true }
    topic   = @{ sb = 280; sa = 100; sl = 300; li = 0;    fi = 0;    fs = 29; color = 4; bold = $true;  rule = $false }
    subhead = @{ sb = 200; sa = 70;  sl = 290; li = 440;  fi = 0;    fs = 27; color = 4; bold = $true;  rule = $false }
    bullet  = @{ sb = 50;  sa = 30;  sl = 300; li = 470;  fi = -250; fs = 27; color = 1; bold = $false; rule = $false }
    bullet2 = @{ sb = 30;  sa = 20;  sl = 295; li = 900;  fi = -250; fs = 26; color = 1; bold = $false; rule = $false }
    source  = @{ sb = 20;  sa = 50;  sl = 275; li = 1100; fi = -220; fs = 23; color = 2; bold = $false; rule = $false }
    limit   = @{ sb = 20;  sa = 20;  sl = 275; li = 900;  fi = 0;    fs = 23; color = 5; bold = $false; rule = $false }
    luck    = @{ sb = 20;  sa = 20;  sl = 275; li = 900;  fi = 0;    fs = 24; color = 2; bold = $false; rule = $false }
    edition = @{ sb = 20;  sa = 20;  sl = 275; li = 1100; fi = 0;    fs = 23; color = 2; bold = $false; rule = $false }
    # 正文段落首行缩进两字（540 twips），长段才不会与上下层级糊成一片。
    body    = @{ sb = 90;  sa = 100; sl = 310; li = 0;    fi = 540;  fs = 27; color = 1; bold = $false; rule = $false }
    blank   = @{ sb = 0;   sa = 0;   sl = 150; li = 0;    fi = 0;    fs = 14; color = 1; bold = $false; rule = $false }
}

# 按行首缩进与标记判断该行属哪一层。缩进是 reportToText 的输出格式，故按缩进即可还原层级。
function Get-ReportLineKind([string]$line) {
    if ([string]::IsNullOrWhiteSpace($line)) { return 'blank' }
    if ($line.StartsWith('【')) { return 'section' }
    if ($line.StartsWith('  〔')) { return 'topic' }
    if ($line.StartsWith('── ') -or $line.StartsWith('  ── ') -or $line.StartsWith('    ── ')) { return 'subhead' }
    if ($line.StartsWith('  · ')) { return 'bullet' }
    if ($line.StartsWith('    · ')) { return 'bullet2' }
    if ($line.StartsWith('      出处：') -or $line.StartsWith('      另说：')) { return 'source' }
    if ($line.StartsWith('    限制：')) { return 'limit' }
    if ($line.StartsWith('    岁运')) { return 'luck' }
    # 古籍依据一节的「作者　版本　［层］」行同样是六格缩进，但不是引文，单独一层以免与出处混淆。
    if ($line.StartsWith('      ')) { return 'edition' }
    return 'body'
}

# RTF 转义：只处理 \ { } 与非 ASCII。中文按 \uN? 写出，避免依赖代码页。
function ConvertTo-RtfText([string]$text) {
    $sb = [Text.StringBuilder]::new($text.Length + 16)
    foreach ($ch in $text.ToCharArray()) {
        $code = [int]$ch
        if ($ch -eq '\') { [void]$sb.Append('\\') }
        elseif ($ch -eq '{') { [void]$sb.Append('\{') }
        elseif ($ch -eq '}') { [void]$sb.Append('\}') }
        elseif ($code -eq 10 -or $code -eq 13) { continue }
        elseif ($code -lt 128) { [void]$sb.Append($ch) }
        else {
            $signed = $code
            if ($code -gt 32767) { $signed = $code - 65536 }
            [void]$sb.Append('\u' + $signed + '?')
        }
    }
    return $sb.ToString()
}

# 把整篇报告转成带层级的 RTF。逐行一 \par，空行只当留白，不丢任何非空行。
# $baseTwips 是左右同宽的边距，用来把正文列居中并限宽：窗口拉宽时只增留白，行不变长。
function New-ReportRtf([string]$text, [int]$baseTwips = 0) {
    $sb = [Text.StringBuilder]::new(($text.Length * 10) + 8192)
    [void]$sb.Append('{\rtf1\ansi\ansicpg936\deff0')
    [void]$sb.Append('{\fonttbl{\f0\fnil\fcharset134 Microsoft YaHei UI;}}')
    [void]$sb.Append('{\colortbl;\red28\green28\blue30;\red112\green112\blue120;\red20\green58\blue102;\red48\green48\blue54;\red146\green100\blue34;\red150\green150\blue158;}')
    foreach ($line in ($text -split "`r?`n")) {
        $kind = Get-ReportLineKind $line
        $style = $ReportLineStyles[$kind]
        $content = $line.TrimStart()
        [void]$sb.Append('\pard')
        [void]$sb.Append('\sl' + $style.sl + '\slmult1')
        [void]$sb.Append('\sb' + $style.sb + '\sa' + $style.sa)
        [void]$sb.Append('\li' + ($style.li + $baseTwips))
        [void]$sb.Append('\ri' + $baseTwips)
        if ($style.fi -ne 0) { [void]$sb.Append('\fi' + $style.fi) }
        if ($style.rule) { [void]$sb.Append('\brdrb\brdrs\brdrw10\brsp160') }
        [void]$sb.Append('\f0\fs' + $style.fs + '\cf' + $style.color)
        if ($style.bold) { [void]$sb.Append('\b') }
        if ($kind -eq 'section') {
            # 节标题后的「（undetermined）」等状态是报告原文的一部分，另用灰色小字接排，不删不改。
            $close = $content.IndexOf('】')
            if ($close -gt 0 -and $close -lt ($content.Length - 1)) {
                [void]$sb.Append(' ' + (ConvertTo-RtfText $content.Substring(0, $close + 1)))
                [void]$sb.Append('\b0\fs23\cf6 ' + (ConvertTo-RtfText $content.Substring($close + 1)))
            } elseif ($content.Length -gt 0) {
                [void]$sb.Append(' ' + (ConvertTo-RtfText $content))
            }
        } elseif ($content.Length -gt 0) {
            $reference = [regex]::Match($content, ' \[依据 \d+\]$')
            if ($reference.Success) {
                [void]$sb.Append(' ' + (ConvertTo-RtfText $content.Substring(0, $reference.Index)))
                [void]$sb.Append('\cf3\ul ' + (ConvertTo-RtfText $reference.Value) + '\ulnone')
            } else {
                [void]$sb.Append(' ' + (ConvertTo-RtfText $content))
            }
        }
        if ($style.bold) { [void]$sb.Append('\b0') }
        [void]$sb.Append('\par')
    }
    [void]$sb.Append('}')
    return $sb.ToString()
}

# 正文列宽上限：窗口拉宽或最大化时只增留白，不让行变长，否则又回到「一整大段」的读感。
$ReportColumnWidth = 820

# 1 CSS 像素 = 15 twips（96 dpi → 1440 twips/英寸）。
function Get-ReportBaseTwips([int]$width) {
    $column = [Math]::Min($ReportColumnWidth, [Math]::Max(260, $width - 48))
    return [int]((($width - $column) / 2) * 15)
}

# 重排 RTF 会重置滚动条，故先记住光标再放回，缩窄/拉宽窗口时不会跳回开头。
function Update-ReportViewLayout($panel) {
    if (!$panel) { return }
    $view = $panel.Tag
    if (!$view) { return }
    $width = $panel.ClientSize.Width
    if ($width -le 0) { return }
    $base = Get-ReportBaseTwips $width
    if ($base -eq $view.base) { return }
    $view.base = $base
    $box = $view.box
    $caret = $box.SelectionStart
    $box.Rtf = New-ReportRtf $view.text $base
    if ($caret -gt 0 -and $caret -le $box.TextLength) {
        $box.SelectionStart = $caret
        $box.ScrollToCaret()
    } else {
        $box.SelectionStart = 0
        $box.ScrollToCaret()
    }
}

# 拖拽改宽时先不重排，停手 120 毫秒再排一次，避免每一像素都重建 RTF。
# 计时器与待排面板都放在脚本作用域：同一时刻只有一个报告窗口在被拖动。
$script:ReportLayoutTimer = $null
$script:ReportLayoutPanel = $null
function Request-ReportViewLayout($panel) {
    if (!$panel) { return }
    $script:ReportLayoutPanel = $panel
    if (!$script:ReportLayoutTimer) {
        $timer = [Windows.Forms.Timer]::new()
        $timer.Interval = 120
        $timer.Add_Tick({
            $script:ReportLayoutTimer.Stop()
            $pending = $script:ReportLayoutPanel
            $script:ReportLayoutPanel = $null
            Update-ReportViewLayout $pending
        })
        $script:ReportLayoutTimer = $timer
    }
    $script:ReportLayoutTimer.Stop()
    $script:ReportLayoutTimer.Start()
}

function Set-ReportViewText($view, [string]$text) {
    $view.Tag.text = $text
    # 先按当前宽度定好边距再建 RTF，只建一次；否则开窗时会先排一遍 0 边距再重排。
    $width = $view.Tag.surface.ClientSize.Width
    if ($width -gt 0) { $view.Tag.base = Get-ReportBaseTwips $width }
    $view.Tag.box.Rtf = New-ReportRtf $text $view.Tag.base
    $view.Tag.box.SelectionStart = 0
    $view.Tag.box.SelectionLength = 0
    $view.Tag.box.ScrollToCaret()
}

# 追加内容（如 DeepSeek 解读）后要停在新增处，否则正文一换就跳回开头，新内容在几千字之外。
function Scroll-ReportViewTo($view, [string]$needle) {
    if (!$needle) { return }
    $index = $view.Tag.box.Text.IndexOf($needle)
    if ($index -lt 0) { return }
    $view.Tag.box.SelectionStart = $index
    $view.Tag.box.SelectionLength = 0
    $view.Tag.box.ScrollToCaret()
}

# 报告专用对话框：正文可滚动、底栏固定、缩放后重排。
# 底栏先加、正文面板后加，Dock 才不会把正文压到按钮下面（与 Show-TextDialog 同一约定）。
function New-ReportView($owner, [string]$caption, [string]$text, [int]$width = 1000, [int]$height = 760, $actions = $null) {
    $workArea = [Windows.Forms.Screen]::FromControl($owner).WorkingArea
    $dialogWidth = [Math]::Min([Math]::Max($width, [int]($workArea.Width * 0.55)), [Math]::Max(720, $workArea.Width - 24))
    $dialogWidth = [Math]::Min($dialogWidth, 1080)
    $dialogHeight = [Math]::Min([Math]::Max($height, [int]($workArea.Height * 0.88)), [Math]::Max(520, $workArea.Height - 60))

    $dialog = [Windows.Forms.Form]::new()
    $dialog.Text = $caption
    $dialog.StartPosition = 'CenterParent'
    $dialog.BackColor = [Drawing.Color]::FromArgb(238, 239, 242)
    $dialog.ClientSize = [Drawing.Size]::new($dialogWidth, $dialogHeight)
    $dialog.MinimumSize = [Drawing.Size]::new([Math]::Min(720, $dialogWidth), [Math]::Min(520, $dialogHeight))
    $dialog.MaximizeBox = $true

    $surface = [Windows.Forms.Panel]::new()
    $surface.Dock = 'Fill'
    $surface.BackColor = [Drawing.Color]::White
    $surface.Padding = [Windows.Forms.Padding]::new(0)

    $box = [Windows.Forms.RichTextBox]::new()
    $box.Dock = 'Fill'
    $box.ReadOnly = $true
    $box.WordWrap = $true
    $box.ScrollBars = 'Vertical'
    $box.BorderStyle = 'None'
    $box.DetectUrls = $false
    $box.BackColor = [Drawing.Color]::White
    $box.ShortcutsEnabled = $true
    $surface.Controls.Add($box)
    # 面板与窗口共用同一份视图状态，重排时读到的 base/text 才是最新的。
    $view = @{ box = $box; surface = $surface; actions = $actions; text = $text; base = 0 }
    $surface.Tag = $view
    $surface.Add_Resize({ Request-ReportViewLayout $this })
    # 事件处理器在调用时另起作用域，取不到函数内的局部变量，故一律经 $this 反查。
    $dialog.Add_ResizeEnd({ if ($this.Tag) { Update-ReportViewLayout $this.Tag.surface } })

    if ($actions) { $dialog.Controls.Add($actions) }
    $dialog.Controls.Add($surface)
    $dialog.Tag = $view

    Set-ReportViewText $dialog $text
    return ,$dialog
}
