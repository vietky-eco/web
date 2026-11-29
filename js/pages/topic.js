import { loadCatalog } from "../core/catalog-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";

const TYPE_LABELS = {
  period: "Thời kỳ",
  place: "Địa danh · Dấu xưa",
  person: "Nhân vật · Chuyện sử",
  event: "Sự kiện · Chuyện sử",
  culture: "Hiện vật · Dấu xưa",
};

const RELATED_DOSSIERS = {
  "phong-tuc": ["cul0033", "cul0002", "plc0001", "per0002"],
  "tin-nguong": ["plc0004", "plc0009", "cul0003", "plc0006"],
  "nghe-thuat": ["cul0030", "cul0032", "cul0034", "plc0007"],
  "le-hoi": ["cul0035", "plc0010", "plc0001", "ppl0002"],
};

const SEASON_DATA = {
  tet: {
    kicker: "TIẾT XUÂN · MỐC LỊCH SỬ NĂM 987",
    title: "Lễ Tịch điền Đọi Sơn và nhịp khai canh đầu xuân",
    practice: "Sum họp gia đình, cúng gia tiên và mở hội xuống đồng đầu năm",
    policy: "Năm 987 vua Lê Đại Hành cày tịch điền khuyến nông (Đại Việt sử ký toàn thư)",
    linkHref: "/chuyen-su/cac-thoi-ky/thoi-tien-le-980-1009",
    linkLabel: "Đọc hồ sơ Thời Tiền Lê (980–1009)",
  },
  ram: {
    kicker: "TIẾT HẠ · GIỮA NĂM ÂM LỊCH",
    title: "Đoan Ngọ mùng 5 và giữ gìn mùa vụ giữa năm",
    practice: "Hái lá thuốc dân gian, diệt sâu bọ và giữ nếp giao hiếu xóm giềng",
    policy: "Triều Lý – Trần tổ chức đắp đê quai vạc phòng lũ và thực thi ngụ binh ư nông",
    linkHref: "/dau-xua/dia-danh/hoa-lu",
    linkLabel: "Xem địa danh Cố đô Hoa Lư",
  },
  muagat: {
    kicker: "TIẾT THU · VỤ MÙA CHÍN",
    title: "Cơm mới rằm tháng Tám và tạ ơn mùa gặt",
    practice: "Dâng lúa gạo mới lên tổ tiên, sum họp trăng rằm sau vụ thu hoạch",
    policy: "Đồ gốm men ngọc bình dân thế kỷ XI–XIV phổ biến trong mâm cơm gia đình",
    linkHref: "/dau-xua/hien-vat/gom-men-ngoc-ly-tran",
    linkLabel: "Xem hiện vật Đĩa gốm men ngọc Lý – Trần",
  },
  lenha: {
    kicker: "TIẾT ĐÔNG · THÁNG CHẠP CUỐI NĂM",
    title: "Tảo mộ tháng Chạp và giữ nếp gia phong",
    practice: "Tu sửa phần mộ tổ tiên, tổng kết việc hương ẩm trong giáp và làng xã",
    policy: "Tài chính – giao thương địa phương vận hành qua đồng tiền bản địa từ thế kỷ X",
    linkHref: "/dau-xua/hien-vat/tien-thai-binh-hung-bao",
    linkLabel: "Xem hiện vật Tiền đồng Thái Bình Hưng Bảo",
  },
};

const BELIEF_DATA = {
  phatgiao: {
    kicker: "CHÙA THÁP & THIỀN TÔNG · THẾ KỶ X–XIV",
    title: "Phật giáo nhập thế từ Hoa Lư đến Yên Tử",
    desc: "Ngay từ buổi đầu tự chủ thời Đinh, nhà nước đã lập hệ thống tăng quan (như Khuông Việt thái sư Ngô Chân Lưu) và dựng nhiều cột kinh đá tại Hoa Lư. Sang thời Lý – Trần, Phật giáo trở thành chỗ dựa tinh thần lớn với hàng loạt quốc tự như chùa Diên Hựu (1049), tháp Báo Thiên (1057), chùa Phật Tích, tháp Phổ Minh và đỉnh cao là Thiền phái Trúc Lâm Yên Tử do Trần Nhân Tông sáng lập.",
    era: "Thế kỷ X – XIV (Đinh, Lý, Trần)",
    relic: "Cột kinh Hoa Lư · Chùa Một Cột · Tháp Phổ Minh",
    source: "Đại Việt sử ký toàn thư · Quần thể Yên Tử",
    src: "/assets/images/culture/beliefs-pho-minh-tower.webp",
    alt: "Tháp Phổ Minh cao 14 tầng xây dựng thời Trần tại Nam Định",
    width: 760,
    height: 1100,
    captionTitle: "Tháp Phổ Minh (Nam Định)",
    captionBody: " — bảo tháp 14 tầng dựng đầu thế kỷ XIV thời Trần. Ảnh: Bonttvn (CC0 · Wikimedia Commons).",
    linkHref: "/dau-xua/dia-danh/den-tran-pho-minh",
    linkLabel: "Mở địa danh Tháp Phổ Minh & Hành cung Tức Mặc",
  },
  nhantran: {
    kicker: "ĐỀN MIẾU & THÀNH HOÀNG · KÝ ỨC TRI ÂN",
    title: "Tín ngưỡng thờ anh hùng dựng nước và giữ nước",
    desc: "Song hành cùng Phật giáo là mạch tín ngưỡng bản địa tôn vinh những bậc khai quốc và danh tướng bảo vệ giang sơn. Từ đền thờ Đinh Tiên Hoàng và Lê Đại Hành ở Hoa Lư đến hệ thống đền thờ Trần Hưng Đạo và Thành hoàng tại các làng xã, lịch sử dân tộc được lưu giữ bền bỉ qua hương khói và nghi lễ cộng đồng.",
    era: "Từ thế kỷ X đến nhiều thế kỷ sau",
    relic: "Khu di tích Hoa Lư · Đền Trần Tức Mặc",
    source: "Bảo tàng Lịch sử Quốc gia · Tư liệu di tích Ninh Bình",
    src: "/assets/img/img0008.webp",
    alt: "Đền thờ vua Lê Đại Hành tại Khu di tích Cố đô Hoa Lư, Ninh Bình",
    width: 1280,
    height: 854,
    captionTitle: "Đền thờ vua Lê Đại Hành (Hoa Lư)",
    captionBody: " — công trình tri ân tiền nhân (kiến trúc hiện tồn mang dấu tích trùng tu đời sau). Ảnh: Jakub Hałun (CC BY 4.0).",
    linkHref: "/dau-xua/dia-danh/hoa-lu",
    linkLabel: "Khám phá địa danh Cố đô Hoa Lư",
  },
  tamgiao: {
    kicker: "NHO HỌC & TAM GIÁO ĐỒNG NGUYÊN · TỪ NĂM 1070",
    title: "Văn Miếu Thăng Long và truyền thống tôn sư trọng đạo",
    desc: "Năm 1070 dưới triều Lý Thánh Tông, triều đình khởi dựng Văn Miếu ở phía nam kinh thành Thăng Long để thờ Khổng Tử và các bậc tiên hiền; năm 1075 mở khoa thi Minh kinh bác học đầu tiên và năm 1076 lập Quốc Tử Giám. Cùng với Đạo giáo và Phật giáo, tinh thần Tam giáo đồng nguyên định hình hệ giá trị học thuật Đại Việt.",
    era: "Thế kỷ XI – XIV (Lý – Trần)",
    relic: "Văn Miếu (1070) · Quốc Tử Giám (1076)",
    source: "Trung tâm Văn Miếu – Quốc Tử Giám (src0007)",
    src: "/assets/img/img0039.webp",
    alt: "Khuê Văn Các trong quần thể Văn Miếu – Quốc Tử Giám tại Hà Nội",
    width: 1200,
    height: 900,
    captionTitle: "Văn Miếu – Quốc Tử Giám (Hà Nội)",
    captionBody: " — di tích khởi dựng từ năm 1070 (Khuê Văn Các dựng năm 1805 thời Nguyễn). Ảnh: Christophe95 (CC BY-SA 4.0).",
    linkHref: "/dau-xua/dia-danh/van-mieu",
    linkLabel: "Mở địa danh Văn Miếu",
  },
};

const ART_DATA = {
  da: {
    kicker: "ĐIÊU KHẮC ĐÁ THỜI LÝ · THẾ KỶ XI–XIII",
    title: "Cột đá chạm rồng và sóng nước khu vực Thăng Long",
    desc: "Nghệ thuật điêu khắc đá thời Lý đạt đến độ tinh xảo cao với hình tượng rồng thân tròn trơn uốn khúc mềm mại, mào lửa thanh thoát quấn quanh đài sen nhiều tầng cánh, phản ánh mỹ cảm Phật giáo hòa quyện với thẩm mỹ cung đình Thăng Long.",
    material: "Đá xanh nguyên khối chạm khắc nổi",
    origin: "Thế kỷ XI–XIII · Khu vực Thăng Long (Hà Nội)",
    repo: "Bảo tàng Lịch sử Quốc gia",
    src: "/assets/images/culture/arts-thang-long-column.webp",
    alt: "Cột đá chạm nổi rồng uốn lượn và hoa văn sóng nước thời Lý khai quật tại khu vực Thăng Long",
    width: 733,
    height: 1100,
    credit: "Ảnh: Daderot (CC0 · Bảo tàng Lịch sử Quốc gia / Wikimedia Commons).",
    linkHref: "/dau-xua/hien-vat/cot-da-cham-rong-thang-long",
    linkLabel: "Xem hồ sơ Cột đá chạm rồng Thăng Long",
  },
  datnung: {
    kicker: "ĐẤT NUNG KIẾN TRÚC THỜI LÝ · 1118–1121",
    title: "Gạch chạm vũ nữ chùa Long Đọi Sơn (Hà Nam)",
    desc: "Bức phù điêu đất nung niên đại 1118–1121 thời Lý Nhân Tông khắc họa vũ nữ uyển chuyển giữa dải mây lửa và hoa văn dây leo. Đây là chứng tích trực quan hiếm hoi nối liền mỹ thuật trang trí chùa tháp với nghệ thuật ca múa thời Lý.",
    material: "Đất nung chạm nổi không men",
    origin: "1118–1121 · Chùa Long Đọi Sơn (Duy Tiên, Hà Nam)",
    repo: "Bảo tàng Mỹ thuật Việt Nam",
    src: "/assets/images/culture/arts-long-doi-dancer.webp",
    alt: "Phiến gạch đất nung chạm khắc hình vũ nữ uyển chuyển thời Lý từ chùa Long Đọi Sơn (1118–1121)",
    width: 1200,
    height: 915,
    credit: "Ảnh: Daderot (CC0 · Bảo tàng Mỹ thuật Việt Nam / Wikimedia Commons).",
    linkHref: "/dau-xua/hien-vat/gach-vu-nu-long-doi",
    linkLabel: "Xem hồ sơ Gạch vũ nữ chùa Long Đọi",
  },
  gom: {
    kicker: "GỐM MEN CUNG ĐÌNH & DÂN GIAN · THẾ KỶ XI–XIV",
    title: "Bình gốm men ngọc chạm nổi cánh sen thời Lý – Trần",
    desc: "Gốm men ngọc và gốm hoa nâu là hai đỉnh cao của nghề gốm Đại Việt suốt bốn thế kỷ XI–XIV. Vai bình đắp nổi hàng cánh sen đều đặn, lớp men ngà rạn mịn ánh ngọc cho thấy kỹ thuật kiểm soát nhiệt độ lò nung tinh tường của thợ thủ công xưa.",
    material: "Đất sét trắng xương mỏng phủ men ngọc rạn",
    origin: "Thế kỷ XI–XIII · Đại Việt",
    repo: "Bộ sưu tập Rijksmuseum (AK-MAK-534)",
    src: "/assets/images/culture/arts-ly-celadon-vase.webp",
    alt: "Bình gốm men ngọc chạm nổi cánh sen quanh vai bình thời Lý – Trần trong bộ sưu tập Rijksmuseum",
    width: 1100,
    height: 1100,
    credit: "Ảnh: Rijksmuseum (CC0 · Wikimedia Commons).",
    linkHref: "/dau-xua/hien-vat/gom-men-ngoc-ly-tran",
    linkLabel: "Xem hồ sơ Gốm men ngọc Lý – Trần",
  },
  trinhdien: {
    kicker: "SÂN KHẤU THỦY ĐÌNH & DÂN GIAN · GHI NHẬN TỪ NĂM 1121",
    title: "Múa rối nước — Sân khấu trên mặt hồ làng Việt",
    desc: "Văn bia tháp Sùng Thiện Diên Linh (1121) thời Lý Nhân Tông đã nhắc đến trò rối nước biểu diễn trước hoàng cung. Nghệ nhân đứng sau mành tre điều khiển con rối gỗ tạc sơn thếp tái hiện đời sống cày cấy, chèo thuyền và huyền tích dân gian trên mặt ao làng.",
    material: "Gỗ sung nhẹ sơn son thếp vàng · Mặt nước thủy đình",
    origin: "Đồng bằng Bắc Bộ · Sử liệu ghi nhận từ thế kỷ XII",
    repo: "Di sản trình diễn dân gian Việt Nam",
    src: "/assets/images/culture/arts-water-puppet.webp",
    alt: "Những con rối gỗ sơn son thếp vàng biểu diễn điệu múa trên mặt nước trong nghệ thuật Múa rối nước",
    width: 1280,
    height: 853,
    credit: "Ảnh: 嘉銘 詹 (CC BY-SA 2.0 · Wikimedia Commons).",
    linkHref: "/dau-xua/hien-vat/ban-in-chieu-doi-do",
    linkLabel: "Xem hồ sơ Bản in Chiếu dời đô",
  },
};

const FESTIVAL_DATA = {
  tichdien: {
    kicker: "SỬ LIỆU TIỀN LÊ · NĂM 987",
    title: "Lễ Tịch điền Đọi Sơn (khởi nguồn năm 987)",
    desc: "Chính sử ghi nhận mùa xuân năm 987, vua Lê Đại Hành đích thân cày ruộng tịch điền dưới chân núi Đọi (Hà Nam) nhằm khuyến khích sản xuất nông nghiệp. Nghi thức lễ hội hiện nay tại Đọi Sơn là hoạt động phục dựng văn hóa cộng đồng dựa trên ký ức lịch sử đó.",
    origin: "Năm 987 · Triều Tiền Lê",
    place: "Vùng núi Đọi (Duy Tiên, Hà Nam)",
    source: "Bảo tàng Lịch sử Quốc gia (src0018)",
    src: "/assets/img/img0044.webp",
    alt: "Tranh minh họa vua Lê Đại Hành cầm cày trong Lễ tịch điền năm 987",
    width: 1280,
    height: 714,
    isAi: true,
    captionTitle: "Tranh minh họa Lễ tịch điền thời Tiền Lê (987)",
    captionBody: " — tác phẩm minh họa biên tập Việt Ký (không phải tư liệu lịch sử đương thời).",
    linkHref: "/chuyen-su/cac-thoi-ky/thoi-tien-le-980-1009",
    linkLabel: "Mở hồ sơ Thời Tiền Lê (980–1009)",
  },
  hoalu: {
    kicker: "HỘI XUÂN CỐ ĐÔ · THÁNG BA ÂM LỊCH",
    title: "Lễ hội Hoa Lư (Trường Yên, Ninh Bình)",
    desc: "Mỗi dịp tháng Ba âm lịch, cư dân vùng Trường Yên tổ chức lễ hội tưởng niệm vua Đinh Tiên Hoàng và vua Lê Đại Hành tại không gian kinh đô thế kỷ X, kết hợp rước nước sông Hoàng Long, tế lễ cổ truyền và nhiều trò diễn tái hiện thời dựng nước.",
    origin: "Tưởng niệm triều Đinh – Tiền Lê (968–1009)",
    place: "Khu di tích Cố đô Hoa Lư (Ninh Bình)",
    source: "Hồ sơ địa danh Hoa Lư (Việt Ký)",
    src: "/assets/images/culture/festivals-hoa-lu.webp",
    alt: "Nghi thức tế lễ truyền thống trước cột nghi môn đá Đền thờ vua Đinh Tiên Hoàng tại Cố đô Hoa Lư",
    width: 1280,
    height: 960,
    isAi: false,
    captionTitle: "Lễ hội Hoa Lư (Trường Yên, Ninh Bình)",
    captionBody: " — nghi thức tế lễ trước nghi môn Đền thờ vua Đinh Tiên Hoàng. Ảnh: Kien1980v (Phạm vi công cộng).",
    linkHref: "/dau-xua/dia-danh/hoa-lu",
    linkLabel: "Khám phá địa danh Cố đô Hoa Lư",
  },
  hoigiong: {
    kicker: "DI SẢN PHI VẬT THỂ UNESCO · 2010",
    title: "Hội Gióng đền Phù Đổng và đền Sóc",
    desc: "Hội Gióng gắn với việc triều Lý Thái Tổ phong tước hiệu và dựng đền thờ Phù Đổng Thiên Vương. Theo hồ sơ UNESCO, nghi thức diễn xướng với ông Hiệu cờ, ngựa trắng và hàng trăm phù giá tái hiện trận đánh giữ nước bằng ngôn ngữ nghệ thuật cộng đồng.",
    origin: "Gắn với triều Lý phong thần & lập đền",
    place: "Đền Phù Đổng (Gia Lâm) & Đền Sóc (Sóc Sơn, Hà Nội)",
    source: "Hồ sơ UNESCO · ich.unesco.org (00443)",
    src: "/assets/images/culture/festivals-hoi-giong.webp",
    alt: "Đoàn rước với cờ hội đỏ và lọng vàng trên triền đê sông Đuống trong lễ hội Gióng ở đền Phù Đổng",
    width: 1280,
    height: 760,
    isAi: false,
    captionTitle: "Lễ hội Gióng (đền Phù Đổng, Hà Nội)",
    captionBody: " — đoàn rước cờ hội và nghi trượng trên triền đê sông Đuống. Ảnh: Hoangvantoanajc (CC BY-SA 3.0).",
    linkHref: "https://ich.unesco.org/en/RL/ging-festival-of-ph-ng-and-sc-temples-00443",
    linkLabel: "Xem hồ sơ Di sản UNESCO (00443)",
  },
  hoilang: {
    kicker: "HỘI LÀNG & TRI ÂN VƯƠNG TRIỀU · THẾ KỶ XIII–XIV",
    title: "Không gian Đền Trần và sinh hoạt kéo co hội làng",
    desc: "Mỗi mùa xuân, cộng đồng dân cư tụ hội về đền miếu tưởng nhớ vương triều Trần tại hành cung Tức Mặc (Nam Định) cũng như mở hội sân đình với các trò vui cổ truyền như kéo co, vật dân tộc — nơi mọi thế hệ cùng dự phần vào nhịp sống làng xã.",
    origin: "Tưởng niệm triều Trần (1225–1400)",
    place: "Nam Định & đồng bằng Bắc Bộ – Bắc Trung Bộ",
    source: "Tư liệu cộng đồng Wikimedia Commons",
    src: "/assets/images/culture/festivals-den-tran.webp",
    alt: "Cổng nghi môn Đền Trần tại Nam Định với câu đối chữ Hán và hàng cây cổ thụ",
    width: 1280,
    height: 850,
    isAi: false,
    captionTitle: "Đền Trần (Nam Định)",
    captionBody: " — không gian hành hương tưởng niệm các vua và danh tướng triều Trần. Ảnh: Hoangvantoanajc (CC0).",
    linkHref: "/dau-xua/dia-danh/den-tran-pho-minh",
    linkLabel: "Mở địa danh Tháp Phổ Minh & Hành cung Tức Mặc",
  },
};

function createDossierLink(item, href, kindLabel, isDraftPreview) {
  const link = document.createElement("a");
  link.className = "vk-topic-link";
  const url = new URL(href, location.href);
  if (isDraftPreview) url.searchParams.set("preview", "1");
  link.href = url.href;

  const copy = document.createElement("span");
  copy.className = "vk-topic-link-copy";

  if (kindLabel) {
    const kind = document.createElement("span");
    kind.className = "vk-topic-link-kind";
    kind.textContent = kindLabel;
    copy.append(kind);
  }

  const title = document.createElement("strong");
  title.textContent = item.title;

  const summary = document.createElement("small");
  summary.textContent = item.summary;

  copy.append(title, summary);
  if (isDraftPreview && item.status !== "published") {
    const status = document.createElement("small");
    status.textContent = "Bản thảo · đang chờ rà soát";
    copy.append(status);
  }
  link.append(copy);
  return link;
}

async function renderTopics() {
  const section = document.querySelector("[data-topic-category]");
  const list = section?.querySelector("[data-topic-articles]");
  const status = section?.querySelector("[data-topic-status]");
  if (!section || !list) return;

  try {
    const [catalog, index] = await Promise.all([loadCatalog(), loadSlugIndex().catch(() => ({}))]);
    const paths = indexDetailPaths(index);
    const byId = new Map(catalog.map((item) => [item.id, item]));
    const category = section.dataset.topicCategory;
    const url = new URL(window.location.href);
    const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    const preview = isLocal && url.searchParams.get("preview") === "1";

    const directEntries = catalog.filter(
      (item) =>
        item.type === "culture" &&
        item.categoryId === category &&
        item.articleId &&
        (item.status === "published" || preview),
    );

    const curatedEntries = (RELATED_DOSSIERS[category] ?? [])
      .map((id) => byId.get(id))
      .filter((item) => item && item.articleId);

    const entries = new Map([...directEntries, ...curatedEntries].map(item => [item.id, item]));
    list.replaceChildren();
    if (status) {
      const published = directEntries.some(item => item.status === "published");
      status.textContent = published ? "Đã có bài viết" : (preview && directEntries.length ? "Bản xem trước" : "Đang biên soạn");
    }

    if (!entries.size) {
      const message = document.createElement("p");
      message.className = "vk-topic-empty";
      message.textContent = "Chưa có hồ sơ đối chiếu khả dụng cho chuyên đề này.";
      list.append(message);
      return;
    }

    for (const item of entries.values()) {
      const kindLabel = item.type === "culture" && item.categoryId !== "hien-vat"
        ? "Văn hóa"
        : TYPE_LABELS[item.type] ?? "Tư liệu";
      list.append(createDossierLink(item, detailPath(item.id, paths), kindLabel, preview));
    }
  } catch {
    if (status) status.textContent = "Chưa tải được nội dung";
    list.textContent = "Không tải được bài viết và hồ sơ liên quan. Vui lòng tải lại trang.";
  }
}

function wireTabGroup(selector, dataAttr, onSelect) {
  const buttons = [...document.querySelectorAll(selector)];
  if (!buttons.length) return;

  const activate = (btn, moveFocus = false) => {
    const key = btn.dataset[dataAttr];
    if (!key) return;
    for (const sibling of buttons) {
      const active = sibling === btn;
      sibling.classList.toggle("is-active", active);
      sibling.setAttribute("aria-selected", String(active));
      sibling.tabIndex = active ? 0 : -1;
    }
    if (moveFocus) btn.focus();
    onSelect(key);
  };

  buttons.forEach((btn, idx) => {
    btn.tabIndex = btn.classList.contains("is-active") ? 0 : -1;
    btn.addEventListener("click", () => activate(btn));
    btn.addEventListener("keydown", (event) => {
      if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) return;
      event.preventDefault();
      const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
      const target = buttons[(idx + delta + buttons.length) % buttons.length];
      activate(target, true);
    });
  });
}

function setCaption(captionEl, isAi, strongText, bodyText) {
  if (!captionEl) return;
  captionEl.replaceChildren();
  if (isAi) {
    const tag = document.createElement("span");
    tag.className = "vk-ai-tag";
    tag.textContent = "Minh họa dự án";
    captionEl.append(tag, " ");
  }
  const strong = document.createElement("strong");
  strong.textContent = strongText;
  captionEl.append(strong, bodyText);
}

function initSeasonTabs() {
  const panels = [...document.querySelectorAll("[data-panel-season-key]")];
  const kickerEl = document.getElementById("season-ledger-kicker");
  const titleEl = document.getElementById("season-ledger-title");
  const practiceEl = document.getElementById("season-ledger-practice");
  const policyEl = document.getElementById("season-ledger-policy");
  const linkEl = document.getElementById("season-ledger-link");

  wireTabGroup("[data-season-key]", "seasonKey", (key) => {
    for (const panel of panels) {
      panel.hidden = panel.dataset.panelSeasonKey !== key;
    }
    const item = SEASON_DATA[key];
    if (!item) return;
    if (kickerEl) kickerEl.textContent = item.kicker;
    if (titleEl) titleEl.textContent = item.title;
    if (practiceEl) practiceEl.textContent = item.practice;
    if (policyEl) policyEl.textContent = item.policy;
    if (linkEl) {
      linkEl.href = item.linkHref;
      linkEl.textContent = item.linkLabel;
    }
  });
}

function initBeliefExplorer() {
  const imgEl = document.getElementById("belief-stage-img");
  const captionEl = document.getElementById("belief-stage-caption");
  const kickerEl = document.getElementById("belief-stage-kicker");
  const titleEl = document.getElementById("belief-stage-title");
  const descEl = document.getElementById("belief-stage-desc");
  const eraEl = document.getElementById("belief-stage-era");
  const relicEl = document.getElementById("belief-stage-relic");
  const sourceEl = document.getElementById("belief-stage-source");
  const linkEl = document.getElementById("belief-stage-link");

  wireTabGroup("[data-belief-key]", "beliefKey", (key) => {
    const item = BELIEF_DATA[key];
    if (!item || !imgEl) return;
    imgEl.src = item.src;
    imgEl.alt = item.alt;
    imgEl.width = item.width;
    imgEl.height = item.height;
    setCaption(captionEl, false, item.captionTitle, item.captionBody);
    if (kickerEl) kickerEl.textContent = item.kicker;
    if (titleEl) titleEl.textContent = item.title;
    if (descEl) descEl.textContent = item.desc;
    if (eraEl) eraEl.textContent = item.era;
    if (relicEl) relicEl.textContent = item.relic;
    if (sourceEl) sourceEl.textContent = item.source;
    if (linkEl) {
      linkEl.href = item.linkHref;
      linkEl.textContent = item.linkLabel;
    }
  });
}

function initArtShowcase() {
  const imgEl = document.getElementById("arts-showcase-img");
  const kickerEl = document.getElementById("arts-showcase-kicker");
  const titleEl = document.getElementById("arts-showcase-title");
  const descEl = document.getElementById("arts-showcase-desc");
  const materialEl = document.getElementById("arts-showcase-material");
  const originEl = document.getElementById("arts-showcase-origin");
  const repoEl = document.getElementById("arts-showcase-repo");
  const creditEl = document.getElementById("arts-showcase-credit");
  const linkEl = document.getElementById("arts-showcase-link");

  wireTabGroup("[data-art-lens]", "artLens", (key) => {
    const item = ART_DATA[key];
    if (!item || !imgEl) return;
    imgEl.src = item.src;
    imgEl.alt = item.alt;
    imgEl.width = item.width;
    imgEl.height = item.height;
    if (kickerEl) kickerEl.textContent = item.kicker;
    if (titleEl) titleEl.textContent = item.title;
    if (descEl) descEl.textContent = item.desc;
    if (materialEl) materialEl.textContent = item.material;
    if (originEl) originEl.textContent = item.origin;
    if (repoEl) repoEl.textContent = item.repo;
    if (creditEl) creditEl.textContent = item.credit;
    if (linkEl) {
      linkEl.href = item.linkHref;
      linkEl.textContent = item.linkLabel;
    }
  });
}

function initFestivalExplorer() {
  const imgEl = document.getElementById("fest-stage-img");
  const captionEl = document.getElementById("fest-stage-caption");
  const kickerEl = document.getElementById("fest-stage-kicker");
  const titleEl = document.getElementById("fest-stage-title");
  const descEl = document.getElementById("fest-stage-desc");
  const originEl = document.getElementById("fest-stage-origin");
  const placeEl = document.getElementById("fest-stage-place");
  const sourceEl = document.getElementById("fest-stage-source");
  const linkEl = document.getElementById("fest-stage-link");

  wireTabGroup("[data-fest-key]", "festKey", (key) => {
    const item = FESTIVAL_DATA[key];
    if (!item || !imgEl) return;
    imgEl.src = item.src;
    imgEl.alt = item.alt;
    imgEl.width = item.width;
    imgEl.height = item.height;
    setCaption(captionEl, item.isAi, item.captionTitle, item.captionBody);
    if (kickerEl) kickerEl.textContent = item.kicker;
    if (titleEl) titleEl.textContent = item.title;
    if (descEl) descEl.textContent = item.desc;
    if (originEl) originEl.textContent = item.origin;
    if (placeEl) placeEl.textContent = item.place;
    if (sourceEl) sourceEl.textContent = item.source;
    if (linkEl) {
      linkEl.href = item.linkHref;
      linkEl.textContent = item.linkLabel;
      if (item.linkHref.startsWith("http")) {
        linkEl.setAttribute("rel", "noopener");
      } else {
        linkEl.removeAttribute("rel");
      }
    }
  });
}

renderTopics();
initSeasonTabs();
initBeliefExplorer();
initArtShowcase();
initFestivalExplorer();
