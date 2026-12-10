# EDA 前台保持 + 播放修复（浏览器插件）

给华渔优课（eda.ndhy.com）课程页用的一个极简 MV3 插件，做两件事：

1. **前台伪装**：把页面的 Page Visibility API 与焦点判断固定成“可见 + 聚焦”，并拦掉
   `visibilitychange` / `blur` / `pagehide` 事件。窗口被其它程序挡住、切到别的标签页，
   视频页仍然认为自己在最前面，播放与进度上报不中断。
2. **播放修补**：给 `.ts` 分片请求追加随机参数，绕开 CDN 上返回 504 的坏边缘节点
   （这是该课程视频卡在 1:40 的真正原因）。

它**不会**破解“不允许快进”，也不改平台的学习时长/完成判定。

## 安装（ego / Chrome / Edge 通用）

1. 打开 `chrome://extensions`（ego 里地址栏直接输入 `chrome://extensions`）。
2. 打开右上角 **开发者模式**。
3. 点 **加载已解压的扩展程序**，选择 `eda-keep-foreground` 这个文件夹。
4. 回到课程页，**刷新一次**（插件只在文档加载时注入）。

如果 ego 的 `chrome://extensions` 打不开，就在你常用的 Chrome / Edge 里装，用法一样。

## 验证是否生效

在课程页按 F12 打开控制台，输入：

```js
document.visibilityState      // 期望 "visible"
document.hasFocus()           // 期望 true
window.__edaKeepForeground    // 期望 true
```

再把 ego 窗口被别的窗口盖住，观察视频时间是否继续走、进度条是否继续增长。

## 关闭

`chrome://extensions` 里关掉开关，或者刷新页面即可恢复原状。

## 已知限制

- 只在 `*.eda.ndhy.com` 上生效（`matches` 里改域名可以扩到别的站点）。
- 需要 Chrome / Chromium 111+（`world: "MAIN"`，ego lite 0.6.x 满足）。
- 平台的学习时长是按实际观看累计的，插件只能保证“不被判为后台”，不能加速完成。
