/* 第十三周本地化补丁（候选，2026-12-08）：原页从网上加载的平滑滚动库换成空替身，不联网 */
window.SmoothScroll = function () { return { destroy() {}, animateScroll() {} }; };
