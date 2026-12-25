// 各國資料：時區、幣別、緊急電話、常用語
const CC={
TW:{n:'台灣',tz:'Asia/Taipei',cur:'TWD',em:[['報警','110'],['救護車・消防','119'],['旅遊諮詢','0800-011-765']]},
JP:{n:'日本',tz:'Asia/Tokyo',cur:'JPY',lang:'ja',em:[['報警','110'],['救護車・消防','119']],toll:'010-800-0885-0885'},
KR:{n:'韓國',tz:'Asia/Seoul',cur:'KRW',lang:'ko',em:[['報警','112'],['救護車・消防','119'],['旅遊諮詢','1330']],toll:'001-800-0885-0885'},
TH:{n:'泰國',tz:'Asia/Bangkok',cur:'THB',lang:'th',em:[['報警','191'],['觀光警察','1155'],['救護車','1669'],['消防','199']],toll:'001-800-0885-0885'},
VN:{n:'越南',tz:'Asia/Ho_Chi_Minh',cur:'VND',lang:'vi',em:[['報警','113'],['消防','114'],['救護車','115']]},
SG:{n:'新加坡',tz:'Asia/Singapore',cur:'SGD',lang:'en',em:[['報警','999'],['救護車・消防','995']],toll:'001-800-0885-0885'},
MY:{n:'馬來西亞',tz:'Asia/Kuala_Lumpur',cur:'MYR',lang:'ms',em:[['報警・救護車・消防','999'],['手機可撥','112']],toll:'00-800-0885-0885'},
ID:{n:'印尼',tz:'Asia/Jakarta',cur:'IDR',lang:'id',em:[['緊急總機','112'],['報警','110'],['救護車','118 或 119'],['消防','113']]},
PH:{n:'菲律賓',tz:'Asia/Manila',cur:'PHP',lang:'en',em:[['報警・救護車・消防','911']],toll:'00-800-0885-0885'},
HK:{n:'香港',tz:'Asia/Hong_Kong',cur:'HKD',lang:'en',em:[['報警・救護車・消防','999']],toll:'006-800-0885-0885'},
MO:{n:'澳門',tz:'Asia/Macau',cur:'MOP',lang:'en',em:[['報警・救護車・消防','999']],toll:'00-800-0885-0885'},
KH:{n:'柬埔寨',tz:'Asia/Phnom_Penh',cur:'KHR',lang:'en',em:[['報警','117'],['消防','118'],['救護車','119']]},
LA:{n:'寮國',tz:'Asia/Vientiane',cur:'LAK',lang:'en',em:[['消防','190'],['報警','191'],['救護車','195']]}};
const CITYTZ={bali:'Asia/Makassar'};
const CUR={TWD:'台幣',JPY:'日圓',KRW:'韓元',THB:'泰銖',VND:'越南盾',SGD:'新加坡幣',MYR:'馬幣',IDR:'印尼盾',PHP:'菲律賓披索',HKD:'港幣',MOP:'澳門元',KHR:'柬埔寨瑞爾',LAK:'寮國基普',USD:'美元'};
const PH_ZH=['你好','謝謝','不好意思','我們有訂位','請給我菜單','這個多少錢？','我要這個','不要辣','我對花生過敏','請問廁所在哪裡？','可以刷卡嗎？','請帶我到這個地址','我需要醫生','請幫我報警'];
const PHRASE={
ja:['こんにちは','ありがとうございます','すみません','予約しています','メニューをください','これはいくらですか？','これをください','辛くしないでください','ピーナッツアレルギーがあります','トイレはどこですか？','カードは使えますか？','この住所までお願いします','お医者さんを呼んでください','警察を呼んでください'],
ko:['안녕하세요','감사합니다','저기요','예약했어요','메뉴판 주세요','이거 얼마예요?','이거 주세요','안 맵게 해 주세요','땅콩 알레르기가 있어요','화장실이 어디예요?','카드 되나요?','이 주소로 가 주세요','의사가 필요해요','경찰을 불러 주세요'],
th:['สวัสดี','ขอบคุณ','ขอโทษ','เราจองโต๊ะไว้แล้ว','ขอเมนูหน่อย','อันนี้ราคาเท่าไหร่','เอาอันนี้','ไม่เอาเผ็ด','แพ้ถั่วลิสง','ห้องน้ำอยู่ที่ไหน','จ่ายด้วยบัตรได้ไหม','ช่วยพาไปที่อยู่นี้','ต้องการหมอ','ช่วยเรียกตำรวจ'],
vi:['Xin chào','Cảm ơn','Xin lỗi','Chúng tôi đã đặt bàn','Cho tôi xem thực đơn','Cái này bao nhiêu tiền?','Cho tôi cái này','Không cay','Tôi bị dị ứng đậu phộng','Nhà vệ sinh ở đâu?','Có thể trả bằng thẻ không?','Vui lòng đưa tôi đến địa chỉ này','Tôi cần bác sĩ','Vui lòng gọi cảnh sát giúp tôi'],
ms:['Helo','Terima kasih','Maafkan saya','Kami ada tempahan','Boleh beri saya menu?','Berapa harga ini?','Saya mahu yang ini','Tidak mahu pedas','Saya alah kepada kacang tanah','Di mana tandas?','Boleh bayar dengan kad?','Tolong bawa saya ke alamat ini','Saya perlukan doktor','Tolong panggil polis'],
id:['Halo','Terima kasih','Permisi','Kami sudah reservasi','Boleh minta menunya?','Ini harganya berapa?','Saya mau yang ini','Tidak pedas','Saya alergi kacang tanah','Toilet di mana?','Bisa bayar dengan kartu?','Tolong antar saya ke alamat ini','Saya butuh dokter','Tolong panggil polisi'],
en:['Hello','Thank you','Excuse me','We have a reservation','May I have the menu?','How much is this?','I would like this one','Not spicy, please','I am allergic to peanuts','Where is the restroom?','Do you take cards?','Please take me to this address','I need a doctor','Please call the police']};
const PACK=['證件・護照','手機與充電器','行動電源','健保卡','常備藥','換洗衣物','雨具','盥洗用品','現金','信用卡'];
const PACK2=['轉接插頭','網卡・漫遊','旅遊保險','簽證・入境資料'];
