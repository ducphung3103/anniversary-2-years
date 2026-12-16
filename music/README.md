# Thư mục Nhạc Kỷ Niệm (`./music/`)

Thư mục này chứa các file nhạc `.mp3` cho Playlist trên trang web.

## Cách thêm hoặc đổi bài hát yêu thích của hai bạn

1. Chép các file nhạc `.mp3` của bạn vào thư mục `./music/` này (ví dụ: `bai-hat-cua-chung-minh.mp3`).
2. Mở file [`../js/data.js`](../js/data.js), tìm mục `playlist` và cập nhật đường dẫn `src`, tên bài hát `title` và tên ca sĩ/ghi chú `artist`:

```js
playlist: [
  {
    title: 'Bài Hát Của Chúng Mình',
    artist: 'Kỷ Niệm 2 Năm',
    src: './music/bai-hat-cua-chung-minh.mp3'
  }
]
```
