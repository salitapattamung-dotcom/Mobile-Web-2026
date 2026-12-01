// Lab02: ฝั่ง client ใช้ JavaScript ล้วน ไม่ใช้เฟรมเวิร์ก
const dform = document.getElementById("search-form");
const dlist = document.getElementById("results");
const dstatus = document.getElementById("status");

dform.addEventListener("submit", async (event) => {
  event.preventDefault();
  const q = dform.q.value.trim();
  const max = dform.max.value;

  // TODO 4: สร้าง URL /api/notebooks พร้อม query string จาก q และ max (ใช้ URLSearchParams)
  //         ใส่ max เฉพาะเมื่อผู้ใช้กรอก
  const params = new URLSearchParams();

  params.set("q", q);

  if (max !== "") {
      params.set("max", max);
  }

  const url = `/api/notebooks?${params.toString()}`;


  // TODO 5: เรียก fetch แล้วแปลงเป็น JSON
  //         - ถ้า response.ok เป็น false ให้แสดงข้อความผิดพลาดใน status
  //         - ถ้าเครือข่ายล้มเหลว (catch) ให้แสดง "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้"
  try {
    dstatus.textContent = "กำลังค้นหา...";

    const response = await fetch(url);

    if (!response.ok) {
        const errorData = await response.json();
        dstatus.textContent =
            errorData.error || "เกิดข้อผิดพลาดในการค้นหา";
        return;
    }

    const items = await response.json();

    render(items);

} catch (error) {
    dstatus.textContent = "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้";
}

});

function render(items) {
 
  // TODO 7:  ถ้าไม่มีรายการ ให้ status แสดง "ไม่พบสินค้า" แล้วจบ
  if (items.length === 0) {
    dstatus.textContent = "ไม่พบสินค้า";
    return;
  }

  // TODO 8:  สำหรับแต่ละรายการ สร้าง <li class="card"> ที่มี <h2> ชื่อ, <p> สเปก และ <p class="price"> ราคา
  //          ใช้ <img> แสดงรูปภาพของโน้ตบุ๊ก 
  //          ใช้ document.createElement และ textContent เท่านั้น (ห้ามใช้ innerHTML กับข้อมูล)
  //          จัดรูปแบบราคาด้วย toLocaleString("th-TH")
  items.forEach((item) => {
    const li = document.createElement("li");
    li.className = "card";

    const img = document.createElement("img");
    img.src = item.image;
    img.alt = item.name;

    const h2 = document.createElement("h2");
    h2.textContent = item.name;

    const spec = document.createElement("p");
    spec.textContent =
        `CPU: ${item.cpu} | GPU: ${item.gpu} | RAM: ${item.ram} | Storage: ${item.storage} | Size: ${item.size}`;

    const price = document.createElement("p");
    price.className = "price";
    price.textContent =
        `${Number(item.price).toLocaleString("th-TH")} บาท`;

    li.append(img, h2, spec, price);

    dlist.appendChild(li);
});

  // TODO 9:  ให้ status แสดง "พบ n รายการ"
  dstatus.textContent = `พบ ${items.length} รายการ`;

}
