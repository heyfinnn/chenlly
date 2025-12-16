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
            <img src="${img.preview}" alt="${img.name}" class="image-preview" onclick="openImageModal(${index})" style="cursor: pointer;">
            <div class="image-info">
                <div class="image-name">${img.name}</div>
                <div class="image-size">${img.size}</div>
            </div>
            <div class="image-actions">
                <button class="action-btn btn-move" onclick="moveImage(${index}, 'up')" ${index === 0 ? 'disabled' : ''}>↑</button>
                <button class="action-btn btn-move" onclick="moveImage(${index}, 'down')" ${index === images.length - 1 ? 'disabled' : ''}>↓</button>
                <label class="action-btn btn-change">
                    Change
                    <input type="file" accept="image/*" style="display: none;" onchange="changeImage(${index}, this)">
                </label>
                <button class="action-btn btn-delete" onclick="deleteImage(${index})">Delete</button>
            </div>
        </div>
        `;
    }).join('');

    // Add drag and drop functionality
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
exportBtn.addEventListener('click', async () => {
    if (images.length === 0) return;

    exportBtn.disabled = true;
    exportBtn.textContent = 'Membuat PDF...';

    try {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const margin = 0;
        const contentWidth = pdfWidth - (margin * 2);
        const contentHeight = pdfHeight - (margin * 2);

        for (let i = 0; i < images.length; i++) {
            if (i > 0) {
                pdf.addPage();
            }

            const img = new Image();
            img.src = images[i].preview;

            await new Promise((resolve) => {
                img.onload = () => {
                    const imgWidth = img.width;
                    const imgHeight = img.height;
                    const ratio = Math.min(contentWidth / imgWidth, contentHeight / imgHeight);
                    const scaledWidth = imgWidth * ratio;
                    const scaledHeight = imgHeight * ratio;
                    const x = (pdfWidth - scaledWidth) / 2;
                    const y = (pdfHeight - scaledHeight) / 2;

                    pdf.addImage(images[i].preview, 'JPEG', x, y, scaledWidth, scaledHeight);
                    resolve();
                };
            });
        }

        const filename = filenameInput.value.trim() || 'dokumen';
        pdf.save(`${filename}.pdf`);

        exportBtn.textContent = 'Export ke PDF';
        exportBtn.disabled = false;
    } catch (error) {
        console.error('Error creating PDF:', error);
        alert('Terjadi kesalahan saat membuat PDF. Silakan coba lagi.');
        exportBtn.textContent = 'Export ke PDF';
        exportBtn.disabled = false;
    }
});

// Image Modal Functions
let currentModalIndex = 0;

function openImageModal(index) {
    currentModalIndex = index;
    const modal = document.getElementById('image-modal');
    const modalImage = document.getElementById('modal-image');
    const modalImageName = document.getElementById('modal-image-name');
    const modalImageIndex = document.getElementById('modal-image-index');
    const modalPrev = document.getElementById('modal-prev');
    const modalNext = document.getElementById('modal-next');
    
    if (images.length > 0 && index >= 0 && index < images.length) {
        modalImage.src = images[index].preview;
        modalImageName.textContent = images[index].name;
        modalImageIndex.textContent = `Gambar ${index + 1} dari ${images.length}`;
        
        // Show/hide navigation buttons
        modalPrev.style.display = index === 0 ? 'none' : 'flex';
        modalNext.style.display = index === images.length - 1 ? 'none' : 'flex';
        
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }
}

function closeImageModal() {
    const modal = document.getElementById('image-modal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

function navigateImage(direction) {
    const newIndex = currentModalIndex + direction;
    if (newIndex >= 0 && newIndex < images.length) {
        openImageModal(newIndex);
    }
}

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeImageModal();
    } else if (e.key === 'ArrowLeft' && currentModalIndex > 0) {
        navigateImage(-1);
    } else if (e.key === 'ArrowRight' && currentModalIndex < images.length - 1) {
        navigateImage(1);
    }
});

