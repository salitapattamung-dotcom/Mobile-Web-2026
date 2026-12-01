import express from "express";
import * as fs from "fs"; 


const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.static("public"));

function file_get_json(file) {
  if (!fs.existsSync(file)) {
    return [];
  }
  return Object.values(JSON.parse(fs.readFileSync(file, "utf-8")));
}

let notebooks = file_get_json("./data.json");
console.log("Notebooks Count:", notebooks.length);

// GET /api/notebooks?q=air&max=20000
app.get("/api/notebooks", (req, res) => {
  const q = String(req.query.q ?? "").trim().toLowerCase();
  const max = req.query.max ? Number(req.query.max) : undefined;

  // TODO 1: ถ้า max ไม่ใช่ตัวเลขหรือติดลบ ให้ตอบ 400 พร้อม { error: "max ต้องเป็นตัวเลขที่ไม่ติดลบ" }
  if (max !== undefined && (!Number.isFinite(max) || max < 0)) {
    return res.status(400).json({
        error: "max ต้องเป็นตัวเลขที่ไม่ติดลบ"
    });
  }

  // TODO 2: กรอง notebooks ให้เหลือรายการที่
  //   - ชื่อ (name),cpu, gpu มีคำ q (ไม่สนตัวพิมพ์เล็กใหญ่) เมื่อ q ไม่ว่าง
  //   - ราคา (price) ไม่เกิน max เมื่อมี max
  let results = notebooks.filter((notebook) => {
    const matchText =
        q === "" ||
        notebook.name.toLowerCase().includes(q) ||
        notebook.cpu.toLowerCase().includes(q) ||
        notebook.gpu.toLowerCase().includes(q);

    const matchPrice =
        max === undefined || notebook.price <= max;

    return matchText && matchPrice;
  });
  // TODO 3: เรียงผลตามราคาจากน้อยไปมาก จำนวนคำตอบไม่เกิน 24 รายการ แล้วตอบเป็น JSON
  results.sort((a, b) => a.price - b.price);

  res.json(results.slice(0, 24));

});

app.listen(PORT, "0.0.0.0", () => console.log(`http://localhost:${PORT}`));
