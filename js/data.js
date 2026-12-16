/**
 * Cấu hình nội dung Kỷ Niệm 2 Năm
 * Chỉnh sửa ngày bắt đầu (startDate), lá thư (letter), danh sách ảnh (photos) hoặc nhạc (playlist) tại đây.
 */
window.ANNIVERSARY_DATA = {
  // Định dạng: YYYY-MM-DD (00:00 giờ địa phương)
  startDate: '2024-12-16T00:00:00',

  letter: {
    date: 'Kỷ Niệm 2 Năm Bên Nhau',
    salutation: 'Gửi người thương,',
    paragraphs: [
      'Hai năm trước, một khoảnh khắc bình yên đã mở ra câu chuyện đẹp nhất của chúng mình.',
      'Cảm ơn vì từng nụ cười, từng cái nắm tay dịu dàng và những ngày tháng luôn có nhau.',
      '730 ngày đi qua thật ấm áp — mong chặng đường phía trước mình vẫn mãi nắm tay nhau như thế.'
    ],
    signoff: 'Thương thật nhiều ♥'
  },

  playlist: [
    {
      title: 'Ngày Đầu Gặp Gỡ',
      artist: 'Giai Điệu Kỷ Niệm · 01',
      src: './music/01-ngay-dau-gap-go.mp3'
    },
    {
      title: 'Hoàng Hôn Bên Nhau',
      artist: 'Bản Waltz Mùa Hồng · 02',
      src: './music/02-hoang-hon-ben-nhau.mp3'
    },
    {
      title: 'Hai Năm Yêu Thương',
      artist: 'Hộp Nhạc Tình Yêu · 03',
      src: './music/03-hai-nam-yeu-thuong.mp3'
    }
  ],

  photos: [
    {
      src: './images/01-first-meet.svg',
      tag: '01 · Lần Đầu Gặp',
      caption: 'Nơi mọi thứ bắt đầu',
      alt: 'Hai tách cà phê ấm áp dưới cánh hoa anh đào rơi'
    },
    {
      src: './images/02-first-date.svg',
      tag: '02 · Buổi Hẹn Đầu',
      caption: 'Ánh mắt ngập ngừng thương',
      alt: 'Bầu trời trăng lưỡi liềm cùng hai trái tim tỏa sáng'
    },
    {
      src: './images/03-first-trip.svg',
      tag: '03 · Chuyến Đi Đầu',
      caption: 'Hoàng hôn hồng bên nhau',
      alt: 'Hoàng hôn hồng pastel dịu dàng trên mặt biển'
    },
    {
      src: './images/04-year-one.svg',
      tag: '04 · Tròn Một Năm',
      caption: '365 ngày gắn bó',
      alt: 'Chiếc bánh kem hai tầng hồng pastel với ngọn nến lung linh'
    },
    {
      src: './images/05-cozy-days.svg',
      tag: '05 · Ngày Bình Yên',
      caption: 'Những khoảnh khắc dịu dàng',
      alt: 'Khung cửa sổ ngập nắng với bình hoa hồng đang nở'
    },
    {
      src: './images/06-two-years.svg',
      tag: '06 · Tròn Hai Năm',
      caption: 'Mãi là người thương nhất',
      alt: 'Hai trái tim đan vào nhau giữa những ánh sao lấp lánh'
    }
  ]
};
