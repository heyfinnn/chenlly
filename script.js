let images = [];
let imageIdCounter = 0;

const fileInput = document.getElementById('file-input');
const imagesContainer = document.getElementById('images-container');
const exportBtn = document.getElementById('export-btn');
const filenameInput = document.getElementById('filename-input');

// Handle file upload
fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
        if (file.type.startsWith('image/')) {
            addImage(file);
        }
    });
    fileInput.value = '';
});

// Add image to list
function addImage(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const imageData = {
            id: imageIdCounter++,
            file: file,
            preview: e.target.result,
            name: file.name,
            size: formatFileSize(file.size)
        };
        images.push(imageData);
        renderImages();
        updateExportButton();
    };
    reader.readAsDataURL(file);
}

// Render all images
function renderImages() {
    const orderInfo = document.getElementById('order-info');

    if (images.length === 0) {
        imagesContainer.innerHTML = '<p class="empty-message">Belum ada gambar yang diupload</p>';
        if (orderInfo) orderInfo.style.display = 'none';
        return;
    }

    if (orderInfo) orderInfo.style.display = 'block';

    imagesContainer.innerHTML = images.map((img, index) => {
        const isFirst = index === 0;
        const isLast = index === images.length - 1;
        const positionLabel = isFirst ? 'Awal' : isLast ? 'Akhir' : '';

        return `
        <div class="image-item" data-id="${img.id}" draggable="true">
            <div class="image-order-badge">
                <span class="order-number">${index + 1}</span>
                ${positionLabel ? `<span class="position-label ${isFirst ? 'label-first' : 'label-last'}">${positionLabel}</span>` : ''}
            </div>

            <img
                src="${img.preview}"
                class="image-preview"
                data-src="${img.preview}"
                draggable="false"
            >

            <div class="image-info">
                <div class="image-name">${img.name}</div>
                <div class="image-size">${img.size}</div>
            </div>

            <div class="image-actions">
                <button class="action-btn btn-move" onclick="moveImage(${index}, 'up')" ${index === 0 ? 'disabled' : ''}>↑</button>
                <button class="action-btn btn-move" onclick="moveImage(${index}, 'down')" ${index === images.length - 1 ? 'disabled' : ''}>↓</button>
                <label class="action-btn btn-change">
                    Change
                    <input type="file" accept="image/*" style="display:none" onchange="changeImage(${index}, this)">
                </label>
                <button class="action-btn btn-delete" onclick="deleteImage(${index})">Delete</button>
            </div>
        </div>
        `;
    }).join('');

    // ✅ INI BAGIAN PENTING (WAJIB ADA)
    document.querySelectorAll('.image-preview').forEach(img => {
        img.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openModal(img.dataset.src);
        });
    });

    addDragAndDrop();
}


// Move image up or down
function moveImage(index, direction) {
    if (direction === 'up' && index > 0) {
        [images[index], images[index - 1]] = [images[index - 1], images[index]];
        renderImages();
    } else if (direction === 'down' && index < images.length - 1) {
        [images[index], images[index + 1]] = [images[index + 1], images[index]];
        renderImages();
    }
}

// Change/replace image
function changeImage(index, input) {
    const file = input.files[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            images[index].file = file;
            images[index].preview = e.target.result;
            images[index].name = file.name;
            images[index].size = formatFileSize(file.size);
            renderImages();
        };
        reader.readAsDataURL(file);
    }
    input.value = '';
}

// Delete image
function deleteImage(index) {
    images.splice(index, 1);
    renderImages();
    updateExportButton();
}

// Add drag and drop functionality
function addDragAndDrop() {
    const items = imagesContainer.querySelectorAll('.image-item');
    let draggedElement = null;

    items.forEach(item => {
        item.addEventListener('dragstart', (e) => {
            draggedElement = item;
            item.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
        });

        item.addEventListener('dragend', () => {
            item.classList.remove('dragging');
        });

        item.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            
            const afterElement = getDragAfterElement(imagesContainer, e.clientY);
            const dragging = imagesContainer.querySelector('.dragging');
            
            if (afterElement == null) {
                imagesContainer.appendChild(dragging);
            } else {
                imagesContainer.insertBefore(dragging, afterElement);
            }
        });

        item.addEventListener('drop', (e) => {
            e.preventDefault();
            if (draggedElement) {
                const draggedId = parseInt(draggedElement.dataset.id);
                const draggedIndex = images.findIndex(img => img.id === draggedId);
                
                const afterElement = getDragAfterElement(imagesContainer, e.clientY);
                let newIndex;
                
                if (afterElement == null) {
                    newIndex = images.length - 1;
                } else {
                    const afterId = parseInt(afterElement.dataset.id);
                    newIndex = images.findIndex(img => img.id === afterId);
                }
                
                // Reorder images array
                const [movedImage] = images.splice(draggedIndex, 1);
                images.splice(newIndex, 0, movedImage);
                
                renderImages();
            }
        });
    });
}

// Helper function for drag and drop
function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.image-item:not(.dragging)')];
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// Format file size
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Update export button state
function updateExportButton() {
    exportBtn.disabled = images.length === 0;
}

// Export to PDF
// Export to PDF (AUTO COMPRESS)
exportBtn.addEventListener('click', async () => {
    if (images.length === 0) return;

    exportBtn.disabled = true;
    exportBtn.textContent = 'Mengompres & Membuat PDF...';

    try {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ unit: 'mm', format: 'a4' });

        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        

        for (let i = 0; i < images.length; i++) {
            if (i > 0) pdf.addPage();

            const compressedImage = await compressImage(
                images[i].preview,
                1600,   // max width
                0.7     // quality
            );

            const img = new Image();
            img.src = compressedImage;

            await new Promise(resolve => {
                img.onload = () => {
                    const pageRatio = pdfWidth / pdfHeight;
                    const imgRatio = img.width / img.height;

                    let w, h, x, y;

                    if (imgRatio > pageRatio) {
                        // gambar lebih lebar → full width
                        w = pdfWidth;
                        h = pdfWidth / imgRatio;
                        x = 0;
                        y = (pdfHeight - h) / 2;
                    } else {
                        // gambar lebih tinggi → full height
                        h = pdfHeight;
                        w = pdfHeight * imgRatio;
                        y = 0;
                        x = (pdfWidth - w) / 2;
                    }


                    pdf.addImage(
                        compressedImage,
                        'JPEG',
                        x,
                        y,
                        w,
                        h,
                        undefined,
                        'FAST'
                    );
                    resolve();
                };
            });
        }

        const filename = filenameInput.value.trim() || 'dokumen';
        pdf.save(`${filename}.pdf`);

    } catch (err) {
        alert('Gagal membuat PDF');
        console.error(err);
    }

    exportBtn.textContent = 'Export ke PDF';
    exportBtn.disabled = false;
});


// kompres image pdf
// Compress image before PDF (reduce size)
function compressImage(src, maxWidth = 1600, quality = 0.7) {
    return new Promise(resolve => {
        const img = new Image();
        img.src = src;

        img.onload = () => {
            let { width, height } = img;

            if (width > maxWidth) {
                height *= maxWidth / width;
                width = maxWidth;
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            resolve(canvas.toDataURL('image/jpeg', quality));
        };
    });
}


// preview image
const modal = document.getElementById('image-modal');
const modalImg = document.getElementById('modal-image');
const closeModalBtn = document.getElementById('close-modal');

// buka modal
function openModal(src) {
    modalImg.src = src;
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

// tutup modal
function closeModal() {
    modal.classList.remove('show');
    modalImg.src = '';
    document.body.style.overflow = '';
}

// event close
closeModalBtn.addEventListener('click', closeModal);
modal.querySelector('.modal-overlay').addEventListener('click', closeModal);
