const pdfInput = document.getElementById("pdfInput");
const cutBtn = document.getElementById("cutBtn");
const pdfStatus = document.getElementById("pdfStatus");
const outputNameInput = document.getElementById("outputName");

let pdfFile = null;

pdfInput.addEventListener("change", (e) => {
    pdfFile = e.target.files[0];

    if (pdfFile) {
        pdfStatus.textContent = `✅ PDF "${pdfFile.name}" berhasil diupload`;
        pdfStatus.style.color = "#4CAF50";
        cutBtn.disabled = false;
    } else {
        pdfStatus.textContent = "❌ Belum ada PDF yang diupload";
        pdfStatus.style.color = "#888";
        cutBtn.disabled = true;
    }
});

cutBtn.addEventListener("click", async () => {
    const start = parseInt(document.getElementById("startPage").value);
    const end = parseInt(document.getElementById("endPage").value);
    const outputName = outputNameInput.value.trim() || "hasil-potong";

    if (!pdfFile || !start || !end || start > end) {
        alert("Periksa file dan nomor halaman");
        return;
    }

    cutBtn.textContent = "Memproses...";
    cutBtn.disabled = true;

    const arrayBuffer = await pdfFile.arrayBuffer();
    const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
    const newPdf = await PDFLib.PDFDocument.create();

    const totalPages = pdfDoc.getPageCount();

    if (start < 1 || end > totalPages) {
        alert(`PDF hanya memiliki ${totalPages} halaman`);
        cutBtn.textContent = "Download PDF";
        cutBtn.disabled = false;
        return;
    }

    for (let i = start - 1; i <= end - 1; i++) {
        const [page] = await newPdf.copyPages(pdfDoc, [i]);
        newPdf.addPage(page);
    }

    const pdfBytes = await newPdf.save();
    const blob = new Blob([pdfBytes], { type: "application/pdf" });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${outputName}.pdf`;
    link.click();

    cutBtn.textContent = "Download PDF";
    cutBtn.disabled = false;
});
