# Snap Save

轻量常驻截图工具，支持 macOS 和 Windows。

## 功能

- 全局快捷键触发截图
- 拖拽选择截图区域
- 调整选区大小
- 点击对号或按 Enter 后自动保存 PNG
- 设置默认保存目录
- 设置截图快捷键
- 设置开机自启动
- macOS 屏幕录制权限检测和系统设置跳转

## 开发运行

```bash
npm install
npm start
```

## 测试

```bash
npm test
npm run smoke
npm audit
```

macOS 首次截图需要在系统设置中允许屏幕录制权限。设置页会在权限未就绪时显示入口。
