# alpha-paste · 阿尔法答题平台粘贴解锁

一个 Tampermonkey / Violentmonkey 用户脚本，解除 `alphacoding.cn` 答题页代码编辑器的粘贴限制。

## 功能

- 在 CodeMirror 5 代码编辑器中按 `Ctrl+V`，直接把剪贴板文本插入光标处（有选区则替换选区）。
- 解除普通 `input` / `textarea` 输入框的粘贴拦截。
- 关闭 Vue 组件上的 `disablePaste` 属性，并清理内联的 `onpaste` / `oncopy` / `oncut` 等事件处理器。
- 让题目文字可以被选中和复制。
- 备用入口：`Alt+V` 粘贴，或在页面控制台执行 `window.alphaPaste('要写入的文本')`。

## 安装

1. 在浏览器中安装 [Tampermonkey](https://www.tampermonkey.net/)（或 Violentmonkey）。
   Chromium 内核浏览器如提示脚本管理权限受限，请在扩展管理页的 Tampermonkey 详情中开启「允许用户脚本」。
2. 点击下面的链接安装脚本：

   <https://raw.githubusercontent.com/SixConStar/alpha-paste/main/alpha-paste.user.js>

   如果浏览器只显示源代码而没有弹出安装页：打开 Tampermonkey 管理面板 → 「实用工具」→「从 URL 安装」，粘贴上面的地址。
3. 打开或刷新 `alphacoding.cn`，按 F12 在控制台看到 `[alpha-paste] 已启用` 即表示生效。

> 也可以使用 CDN 地址安装：
> `https://cdn.jsdelivr.net/gh/SixConStar/alpha-paste@main/alpha-paste.user.js`

## 使用方法

| 操作 | 效果 |
| --- | --- |
| `Ctrl+V` | 在代码区或填空题输入框中直接粘贴 |
| `Alt+V` | 读取剪贴板并写入当前代码编辑器 |
| `window.alphaPaste('文本')` | 在控制台把指定文本写入当前代码编辑器 |

## 更新

脚本头部已经配置了 `@updateURL` 与 `@downloadURL`，均指向本仓库 `main` 分支的原始脚本地址。发布新版本时：

1. 将脚本头部的 `@version` 递增（例如 `1.1` → `1.2`）。
2. 提交并推送到 GitHub：

   ```powershell
   git add -A
   git commit -m "chore: release v1.2"
   git push
   ```

3. Tampermonkey 会按照 `@updateURL` 定期检查更新，也可以在管理面板中手动点击「检查更新」。
   `raw.githubusercontent.com` 与 jsDelivr 都有缓存，推送后链接内容可能要等几分钟才刷新。

## 仓库结构

```text
alpha-paste/
├── alpha-paste.user.js   # 用户脚本本体（文件名以 .user.js 结尾，便于脚本管理器识别）
├── README.md             # 项目说明
└── LICENSE               # MIT 许可证
```

## 说明

- 安装与更新地址已指向 `https://github.com/SixConStar/alpha-paste`。
- 脚本不包含 Cookie、Token、账号密码等凭据，也没有网络上传逻辑。
- `@author` 与许可证版权人沿用原始脚本的署名；如果脚本包含他人的代码，请确认有权以所选许可证发布。

## 许可证

[MIT](./LICENSE)
