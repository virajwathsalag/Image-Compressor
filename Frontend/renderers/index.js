const { jsPDF } = window.jspdf;
const Chart = window.Chart;
const html2canvas = window.html2canvas;

const imageInput = document.getElementById("imageInput");
const compressBtn = document.getElementById("compressBtn");
const progressDiv = document.getElementById("progress");
const progressBar = document.getElementById("progressBar");
const resultsDiv = document.getElementById("results");
const historyTable = document.getElementById("historyTable");
const previewDiv = document.getElementById("preview");
const originalImg = document.getElementById("originalImg");
const compressedImg = document.getElementById("compressedImg");
const themeToggle = document.getElementById("themeToggle");
const sidebarItems = document.querySelectorAll('.sidebar nav li');
const uploadSection = document.getElementById('uploadSection');
const historySection = document.getElementById('historySection');
const settingsSection = document.getElementById('settingsSection');
const compressionMethodSelect = document.getElementById('compressionMethod');
const compressionDescription = document.getElementById('compressionDescription');
const outputFolderInput = document.getElementById('outputFolder');
const selectFolderBtn = document.getElementById('selectFolderBtn');
const maxSizeSlider = document.getElementById('maxSize');
const maxSizeValue = document.getElementById('maxSizeValue');
const previewTab = document.getElementById('previewTab');
const compressedTab = document.getElementById('compressedTab');
const selectedImagesPreview = document.getElementById('selectedImagesPreview');
const compressedImagesPreview = document.getElementById('compressedImagesPreview');
const imageGrid = document.getElementById('imageGrid');
const compressedGrid = document.getElementById('compressedGrid');
const imageModal = document.getElementById('imageModal');
const modalImage = document.getElementById('modalImage');
const modalTitle = document.getElementById('modalTitle');
const modalClose = document.querySelector('.modal-close');
const closeModalBtn = document.getElementById('closeModalBtn');
const downloadImageBtn = document.getElementById('downloadImageBtn');

let history = [];
let historyChart = null;
let currentImageData = null; // Store current image data for download

// API Base URL
const API_BASE_URL = 'http://127.0.0.1:5000';

// Direct API calls (fallback if window.api is not available)
async function apiCall(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('API call failed:', error);
    return { error: error.message };
  }
}

// Test connection function
async function testConnection() {
  return await apiCall('/test-connection');
}

// Compression functions
async function compressImage(formData, quality, maxSize, aspectRatio, compressionMethod = 'jpeg', outputFolder = '') {
  try {
    const url = `${API_BASE_URL}/upload-images/${quality}/${maxSize}/${aspectRatio}/${compressionMethod}`;
    const response = await fetch(url, {
      method: 'POST',
      body: formData,
      headers: {
        'X-Output-Folder': outputFolder || ''
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Compression failed:', error);
    return { error: error.message };
  }
}

async function compressImageHuffman(formData, outputFolder = '') {
  try {
    const response = await fetch(`${API_BASE_URL}/compress-huffman`, {
      method: 'POST',
      body: formData,
      headers: {
        'X-Output-Folder': outputFolder || ''
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Huffman compression failed:', error);
    return { error: error.message };
  }
}

// Get compression methods
async function getCompressionMethods() {
  return await apiCall('/compression-methods');
}

// Get available dimensions
async function getAvailableDimensions() {
  return await apiCall('/available-dimensions');
}

// Get history
async function getHistory(sortBy = 'date', order = 'desc') {
  return await apiCall(`/history?sort_by=${sortBy}&order=${order}`);
}

// Get statistics
async function getStatistics() {
  return await apiCall('/history/statistics');
}

// Clear history
async function clearHistory() {
  try {
    const response = await fetch(`${API_BASE_URL}/history/clear`, {
      method: 'DELETE'
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Clear history failed:', error);
    return { error: error.message };
  }
}

sidebarItems.forEach(item => {
  item.addEventListener('click', () => {
    sidebarItems.forEach(i => i.classList.remove('active'));
    item.classList.add('active');

    uploadSection.classList.add('hidden');
    historySection.classList.add('hidden');
    settingsSection.classList.add('hidden');

    const sectionName = item.querySelector('span').textContent.trim().toLowerCase();
    if (sectionName === 'upload') uploadSection.classList.remove('hidden');
    if (sectionName === 'history') historySection.classList.remove('hidden');
    if (sectionName === 'settings') settingsSection.classList.remove('hidden');
  });
});

// Compression method change handler
compressionMethodSelect.addEventListener('change', (e) => {
  const method = e.target.value;
  updateCompressionDescription(method);
});

// Size slider handler
maxSizeSlider.addEventListener('input', (e) => {
  const value = parseFloat(e.target.value);
  maxSizeValue.textContent = `${value} MB`;
});

// Preview tab handlers
previewTab.addEventListener('click', () => {
  previewTab.classList.add('active');
  compressedTab.classList.remove('active');
  selectedImagesPreview.classList.remove('hidden');
  compressedImagesPreview.classList.add('hidden');
});

compressedTab.addEventListener('click', () => {
  compressedTab.classList.add('active');
  previewTab.classList.remove('active');
  compressedImagesPreview.classList.remove('hidden');
  selectedImagesPreview.classList.add('hidden');
});

// Folder selection handler
selectFolderBtn.addEventListener('click', async () => {
  try {
    console.log('Folder selection clicked');
    
    // For Electron, we can use the dialog API
    if (window.electronAPI && window.electronAPI.showOpenDialog) {
      console.log('Using Electron dialog API');
      const result = await window.electronAPI.showOpenDialog({
        properties: ['openDirectory'],
        title: 'Select Output Folder for Compressed Images'
      });
      console.log('Dialog result:', result);
      
      if (!result.canceled && result.filePaths && result.filePaths.length > 0) {
        outputFolderInput.value = result.filePaths[0];
        console.log('Selected folder:', result.filePaths[0]);
      } else {
        console.log('Dialog canceled or no folder selected');
      }
    } else {
      console.log('Electron API not available, using fallback');
      // Fallback for web version - use HTML5 file input
      const input = document.createElement('input');
      input.type = 'file';
      input.webkitdirectory = true;
      input.onchange = (e) => {
        const files = e.target.files;
        if (files.length > 0) {
          // Get the directory path from the first file
          const path = files[0].webkitRelativePath.split('/')[0];
          outputFolderInput.value = path;
          console.log('Selected folder (web fallback):', path);
        }
      };
      input.click();
    }
  } catch (error) {
    console.error('Error selecting folder:', error);
    alert('Error selecting folder. Please enter the path manually.');
  }
});

// Handle file selection (don't auto-process)
imageInput.addEventListener('change', async (e) => {
  console.log('Files selected:', e.target.files.length);
  
  if (e.target.files.length === 0) {
    return;
  }
  
  // Show preview of selected files
  showFilePreview();
  
  // Enable compress button
  compressBtn.disabled = false;
  compressBtn.textContent = '🚀 Compress Images';
});

function showFilePreview() {
  if (!imageInput.files.length) return;
  
  // Clear previous images
  imageGrid.innerHTML = '';
  
  // Display all selected images
  Array.from(imageInput.files).forEach((file, index) => {
    if (file.type.startsWith('image/')) {
      const imageItem = document.createElement('div');
      imageItem.className = 'image-item';
      
      const img = document.createElement('img');
      img.src = URL.createObjectURL(file);
      img.alt = file.name;
      
      const imageInfo = document.createElement('div');
      imageInfo.className = 'image-info';
      
      const imageName = document.createElement('div');
      imageName.className = 'image-name';
      imageName.textContent = file.name;
      
      const imageSize = document.createElement('div');
      imageSize.className = 'image-size';
      imageSize.textContent = formatFileSize(file.size);
      
      imageInfo.appendChild(imageName);
      imageInfo.appendChild(imageSize);
      
      imageItem.appendChild(img);
      imageItem.appendChild(imageInfo);
      imageGrid.appendChild(imageItem);
    }
  });
  
  // Show preview section and switch to selected images tab
  previewDiv.classList.remove("hidden");
  animateSection("preview");
  
  // Switch to selected images tab
  previewTab.classList.add('active');
  compressedTab.classList.remove('active');
  selectedImagesPreview.classList.remove('hidden');
  compressedImagesPreview.classList.add('hidden');
  
  // Clear compressed image preview
  compressedGrid.innerHTML = "";
}

function showCompressedResults(result) {
  if (!result.processed_files || result.processed_files.length === 0) return;
  
  // Clear previous compressed images
  compressedGrid.innerHTML = '';
  
  // Display all compressed images
  result.processed_files.forEach((file, index) => {
    if (file.error) {
      // Show error for this file
      const errorItem = document.createElement('div');
      errorItem.className = 'compressed-item';
      errorItem.innerHTML = `
        <div class="compression-info">
          <div class="filename">${file.filename}</div>
          <div style="color: #e74c3c; margin-top: 10px;">Error: ${file.error}</div>
        </div>
      `;
      compressedGrid.appendChild(errorItem);
    } else if (file.compressed_data) {
      // Find the original file
      const originalFile = Array.from(imageInput.files).find(f => f.name === file.filename);
      
      const compressedItem = document.createElement('div');
      compressedItem.className = 'compressed-item';
      
      // Create comparison images
      const comparisonImages = document.createElement('div');
      comparisonImages.className = 'comparison-images';
      
      // Original image
      const originalPair = document.createElement('div');
      originalPair.className = 'image-pair';
      
      const originalImg = document.createElement('img');
      if (originalFile) {
        originalImg.src = URL.createObjectURL(originalFile);
      }
      originalImg.alt = 'Original';
      originalImg.style.cursor = 'pointer';
      originalImg.title = 'Click to view full size';
      
      // Add click handler for original image
      originalImg.addEventListener('click', () => {
        if (originalFile) {
          openImageModal(
            URL.createObjectURL(originalFile),
            `Original: ${file.filename}`,
            null
          );
        }
      });
      
      const originalLabel = document.createElement('p');
      originalLabel.textContent = 'Original (Click to view)';
      
      originalPair.appendChild(originalImg);
      originalPair.appendChild(originalLabel);
      
      // Compressed image
      const compressedPair = document.createElement('div');
      compressedPair.className = 'image-pair';
      
      const compressedImg = document.createElement('img');
      compressedImg.src = "data:image/jpeg;base64," + file.compressed_data;
      compressedImg.alt = 'Compressed';
      compressedImg.style.cursor = 'pointer';
      compressedImg.title = 'Click to view full size';
      
      // Add click handler for compressed image
      compressedImg.addEventListener('click', () => {
        openImageModal(
          "data:image/jpeg;base64," + file.compressed_data,
          `Compressed: ${file.filename}`,
          file.compressed_data
        );
      });
      
      const compressedLabel = document.createElement('p');
      compressedLabel.textContent = 'Compressed (Click to view)';
      
      compressedPair.appendChild(compressedImg);
      compressedPair.appendChild(compressedLabel);
      
      comparisonImages.appendChild(originalPair);
      comparisonImages.appendChild(compressedPair);
      
      // Create compression info
      const compressionInfo = document.createElement('div');
      compressionInfo.className = 'compression-info';
      
      const filename = document.createElement('div');
      filename.className = 'filename';
      filename.textContent = file.filename;
      
      const stats = document.createElement('div');
      stats.className = 'stats';
      
      const originalSize = document.createElement('div');
      originalSize.className = 'original-size';
      originalSize.textContent = formatFileSize(file.original_size);
      
      const compressedSize = document.createElement('div');
      compressedSize.className = 'compressed-size';
      compressedSize.textContent = formatFileSize(file.compressed_size);
      
      const compressionRatio = document.createElement('div');
      compressionRatio.className = 'compression-ratio';
      compressionRatio.textContent = `${file.compression_ratio}%`;
      
      stats.appendChild(originalSize);
      stats.appendChild(compressedSize);
      stats.appendChild(compressionRatio);
      
      compressionInfo.appendChild(filename);
      compressionInfo.appendChild(stats);
      
      compressedItem.appendChild(comparisonImages);
      compressedItem.appendChild(compressionInfo);
      compressedGrid.appendChild(compressedItem);
    }
  });
  
  // Switch to compressed results tab
  compressedTab.classList.add('active');
  previewTab.classList.remove('active');
  compressedImagesPreview.classList.remove('hidden');
  selectedImagesPreview.classList.add('hidden');
  
  previewDiv.classList.remove("hidden");
  animateSection("preview");
}

// Modal functionality
function openImageModal(imageSrc, title, imageData = null) {
  modalImage.src = imageSrc;
  modalTitle.textContent = title;
  currentImageData = imageData;
  imageModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden'; // Prevent background scrolling
}

function closeImageModal() {
  imageModal.classList.add('hidden');
  document.body.style.overflow = 'auto'; // Restore scrolling
  modalImage.src = '';
  modalTitle.textContent = '';
  currentImageData = null;
}

function downloadCurrentImage() {
  if (!currentImageData) {
    // Fallback: try to download from modal image src
    const link = document.createElement('a');
    link.href = modalImage.src;
    link.download = modalTitle.textContent || 'compressed_image.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }
  
  // Convert base64 to blob and download
  try {
    const byteCharacters = atob(currentImageData);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'image/jpeg' });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = modalTitle.textContent || 'compressed_image.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error downloading image:', error);
    alert('Error downloading image. Please try again.');
  }
}

function updateCompressionDescription(method) {
  const descriptions = {
    'jpeg': 'JPEG Quality Compression: Reduces file size by lowering image quality. Creates viewable images with smaller file sizes. Good for photos and web images.',
    'huffman': 'Huffman-Optimized Compression: Uses Huffman-inspired algorithms to find the optimal compression settings. Creates viewable JPEG images with maximum compression while maintaining quality. Best for achieving the smallest file sizes.'
  };
  
  compressionDescription.textContent = descriptions[method] || 'Select a compression method to see details';
}

function animateSection(sectionId) {
  const el = document.getElementById(sectionId);
  if (el) {
    el.style.opacity = "0";
    el.style.transform = "translateY(20px)";
    setTimeout(() => {
      el.style.opacity = "1";
      el.style.transform = "translateY(0)";
    }, 50);
  }
}

// Theme toggle
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  if (document.body.classList.contains("dark")) {
    themeToggle.textContent = "☀️ Light Mode";
    localStorage.setItem("theme", "dark");
  } else {
    themeToggle.textContent = "🌙 Dark Mode";
    localStorage.setItem("theme", "light");
  }

  console.log("Theme toggled. Current classes:", document.body.className);
  console.log("bg-color:", getComputedStyle(document.body).getPropertyValue("--bg-color"));
});

// Function to process selected files automatically
async function processSelectedFiles() {
  console.log('Processing selected files automatically...');
  
  if (!imageInput.files.length) {
    console.log('No files selected');
    alert('Please select at least one image file!');
    return;
  }

  const quality = document.getElementById('quality').value;
  const aspectRatio = document.getElementById('aspect').value;
  const compressionMethod = document.getElementById('compressionMethod').value;
  const outputFolder = document.getElementById('outputFolder').value;
  const maxSizeMB = parseFloat(maxSizeSlider.value);
  const maxSize = maxSizeMB * 1024 * 1024; // Convert MB to bytes

  console.log('Compression settings:', { quality, aspectRatio, compressionMethod, maxSize, outputFolder });

  const formData = new FormData();
  for (let file of imageInput.files) {
    formData.append("images", file);
    console.log('Added file to FormData:', file.name, file.size);
  }

  progressDiv.classList.remove("hidden");
  animateSection("progress");
  progressBar.value = 20;

  let result;
  
  // Choose compression method
  console.log('Calling compression API...');
  if (compressionMethod === 'huffman') {
    console.log('Using Huffman compression');
    result = await compressImageHuffman(formData, outputFolder);
  } else {
    console.log('Using JPEG compression');
    result = await compressImage(formData, quality, maxSize, aspectRatio, compressionMethod, outputFolder);
  }

  console.log('Compression result:', result);
  progressBar.value = 100;

  // Process the result
  await handleCompressionResult(result, compressionMethod);
}

// Function to handle compression results
async function handleCompressionResult(result, compressionMethod) {
  if (result.error) {
    resultsDiv.innerHTML = `<p style="color:red;">Error: ${result.error}</p>`;
    resultsDiv.classList.remove("hidden");
    previewDiv.classList.add("hidden");
  } else {
    let totalOriginal = 0;
    let totalCompressed = 0;
    let resultsHtml = '<h3>Compression Results</h3>';
    
    result.processed_files.forEach((file, index) => {
      if (file.error) {
        resultsHtml += `<p style="color:red;">${file.filename}: ${file.error}</p>`;
      } else {
        totalOriginal += file.original_size;
        totalCompressed += file.compressed_size;
        
        // Display for both Huffman and JPEG compression (both now produce viewable images)
        if (compressionMethod === 'huffman') {
          resultsHtml += `
            <div style="margin-bottom: 10px; padding: 10px; border: 1px solid #ddd; border-radius: 5px;">
              <strong>${file.filename}</strong><br>
              Original: ${formatFileSize(file.original_size)} (${file.original_dimensions[0]}×${file.original_dimensions[1]})<br>
              Compressed: ${formatFileSize(file.compressed_size)} (${file.final_dimensions[0]}×${file.final_dimensions[1]})<br>
              Compression: ${file.compression_ratio}%<br>
              Method: ${file.compression_method || compressionMethod} | <em>Huffman-optimized JPEG</em><br>
              <small>Saved to: ${file.output_path || 'Outputs folder'}</small>
            </div>
          `;
        } else {
          resultsHtml += `
            <div style="margin-bottom: 10px; padding: 10px; border: 1px solid #ddd; border-radius: 5px;">
              <strong>${file.filename}</strong><br>
              Original: ${formatFileSize(file.original_size)} (${file.original_dimensions[0]}×${file.original_dimensions[1]})<br>
              Compressed: ${formatFileSize(file.compressed_size)} (${file.final_dimensions[0]}×${file.final_dimensions[1]})<br>
              Compression: ${file.compression_ratio}%<br>
              Method: ${file.compression_method || compressionMethod} | Quality: ${document.getElementById('quality').value} | Aspect: ${document.getElementById('aspect').value}<br>
              <small>Saved to: ${file.output_path || 'Outputs folder'}</small>
            </div>
          `;
        }
      }
    });

    resultsHtml += `
      <div style="margin-top: 15px; padding: 10px; background: #f0f0f0; border-radius: 5px;">
        <strong>Total:</strong> ${formatFileSize(totalOriginal)} → ${formatFileSize(totalCompressed)} 
        (${((1 - totalCompressed / totalOriginal) * 100).toFixed(2)}% reduction)
      </div>
    `;

    resultsDiv.innerHTML = resultsHtml;
    resultsDiv.classList.remove("hidden");
    animateSection("results");

    // Show preview for all compressed images
    if (result.processed_files.length > 0) {
      showCompressedResults(result);
    }

    // Refresh history from backend
    await loadHistoryFromBackend();
  }
}

compressBtn.addEventListener("click", async () => {
  console.log('Compress button clicked!');
  
  // Disable button during processing
  compressBtn.disabled = true;
  compressBtn.textContent = '⏳ Compressing...';
  
  try {
    await processSelectedFiles();
  } finally {
    // Re-enable button after processing
    compressBtn.disabled = false;
    compressBtn.textContent = '🚀 Compress Images';
  }
});

const resetBtn = document.getElementById("resetBtn");

resetBtn.addEventListener("click", () => {
  // Hide progress, results, and preview
  progressDiv.classList.add("hidden");
  resultsDiv.classList.add("hidden");
  previewDiv.classList.add("hidden");

  // Clear contents
  resultsDiv.innerHTML = "";
  imageGrid.innerHTML = "";
  compressedGrid.innerHTML = "";

  // Reset file input
  imageInput.value = "";

  // Reset progress bar
  progressBar.value = 0;
  
  // Disable compress button
  compressBtn.disabled = true;
  compressBtn.textContent = '🚀 Compress Images';
  
  // Reset preview tabs
  previewTab.classList.add('active');
  compressedTab.classList.remove('active');
  selectedImagesPreview.classList.remove('hidden');
  compressedImagesPreview.classList.add('hidden');
});

async function loadHistoryFromBackend() {
  try {
    const response = await getHistory();
    if (response.error) {
      console.error('Error loading history:', response.error);
      return;
    }
    history = response.history;
    updateHistoryTable();
  } catch (error) {
    console.error('Error loading history:', error);
  }
}

function updateHistoryTable() {
  let html = `
    <div style="margin-bottom: 10px;">
      <button id="sortByDate" style="margin-right: 5px;">Sort by Date</button>
      <button id="sortBySize" style="margin-right: 5px;">Sort by Size</button>
      <button id="sortByRatio" style="margin-right: 5px;">Sort by Ratio</button>
      <button id="clearHistory" style="margin-left: 10px; background: #e74c3c; color: white;">Clear History</button>
    </div>
    <thead>
      <tr>
        <th>Filename</th>
        <th>Date</th>
        <th>Original Size</th>
        <th>Compressed Size</th>
        <th>Compression %</th>
        <th>Method</th>
        <th>Quality</th>
        <th>Aspect Ratio</th>
      </tr>
    </thead>
    <tbody>
  `;

  for (let entry of history) {
    html += `
      <tr>
        <td>${entry.filename}</td>
        <td>${new Date(entry.timestamp).toLocaleString()}</td>
        <td>${formatFileSize(entry.original_size)}</td>
        <td>${formatFileSize(entry.compressed_size)}</td>
        <td>${entry.compression_ratio}%</td>
        <td>${entry.compression_method || 'jpeg'}</td>
        <td>${entry.quality}</td>
        <td>${entry.aspect_ratio}</td>
      </tr>
    `;
  }

  html += `</tbody>`;
  historyTable.innerHTML = html;

  // Add event listeners for sorting buttons
  document.getElementById('sortByDate')?.addEventListener('click', () => sortHistory('date'));
  document.getElementById('sortBySize')?.addEventListener('click', () => sortHistory('size'));
  document.getElementById('sortByRatio')?.addEventListener('click', () => sortHistory('compression_ratio'));
  document.getElementById('clearHistory')?.addEventListener('click', clearHistoryConfirm);

  // Update chart
  updateHistoryChart();
}

async function sortHistory(sortBy) {
  try {
    const response = await getHistory(sortBy, 'desc');
    if (response.error) {
      console.error('Error sorting history:', response.error);
      return;
    }
    history = response.history;
    updateHistoryTable();
  } catch (error) {
    console.error('Error sorting history:', error);
  }
}

async function clearHistoryConfirm() {
  if (confirm('Are you sure you want to clear all compression history? This action cannot be undone.')) {
    try {
      const response = await clearHistory();
      if (response.error) {
        alert('Error clearing history: ' + response.error);
        return;
      }
      history = [];
      updateHistoryTable();
      alert('History cleared successfully!');
    } catch (error) {
      alert('Error clearing history: ' + error.message);
    }
  }
}

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
}

function updateHistoryChart() {
  if (history.length === 0) {
    if (historyChart) {
      historyChart.destroy();
      historyChart = null;
    }
    return;
  }

  const labels = history.map((h, i) => h.filename || `File ${i + 1}`);
  const ratios = history.map(h => h.compression_ratio);
  const originalSizes = history.map(h => h.original_size / 1024); // Convert to KB
  const compressedSizes = history.map(h => h.compressed_size / 1024); // Convert to KB

  if (historyChart) {
    historyChart.destroy();
  }

  const ctx = document.getElementById("historyChart").getContext("2d");

  historyChart = new Chart(ctx, {
    data: {
      labels: labels,
      datasets: [
        {
          type: "line",
          label: "Compression Ratio (%)",
          data: ratios,
          borderColor: "rgba(52, 152, 219, 1)",
          backgroundColor: "rgba(52, 152, 219, 0.2)",
          yAxisID: "y1",
          tension: 0.3,
          pointRadius: 5,
          pointHoverRadius: 7,
          fill: true
        },
        {
          type: "bar",
          label: "Original Size (KB)",
          data: originalSizes,
          backgroundColor: "rgba(231, 76, 60, 0.7)",
          borderColor: "rgba(231, 76, 60, 1)",
          borderWidth: 1,
          yAxisID: "y"
        },
        {
          type: "bar",
          label: "Compressed Size (KB)",
          data: compressedSizes,
          backgroundColor: "rgba(46, 204, 113, 0.7)",
          borderColor: "rgba(46, 204, 113, 1)",
          borderWidth: 1,
          yAxisID: "y"
        }
      ]
    },
    options: {
      responsive: true,
      interaction: {
        mode: "index",
        intersect: false
      },
      plugins: {
        legend: { position: "top" },
        tooltip: { enabled: true }
      },
      scales: {
        y: {
          type: "linear",
          position: "left",
          title: { display: true, text: "File Size (KB)" }
        },
        y1: {
          type: "linear",
          position: "right",
          title: { display: true, text: "Compression Ratio (%)" },
          grid: { drawOnChartArea: false }
        },
        x: {
          title: { display: true, text: "Compression Runs" }
        }
      }
    }
  });
}

// Download CSV
document.getElementById("downloadCSV").addEventListener("click", () => {
  if (history.length === 0) {
    alert("No history to export!");
    return;
  }

  let csvContent = "Filename,Date,Original Size (bytes),Compressed Size (bytes),Compression Ratio (%),Quality,Aspect Ratio\n";
  history.forEach(row => {
    const date = new Date(row.timestamp).toISOString();
    csvContent += `"${row.filename}","${date}",${row.original_size},${row.compressed_size},${row.compression_ratio},"${row.quality}","${row.aspect_ratio}"\n`;
  });

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "compression_history.csv";
  a.click();
  URL.revokeObjectURL(url);
});

// Download PDF (table + chart snapshot)
document.getElementById("downloadPDF").addEventListener("click", async () => {
  if (history.length === 0) {
    alert("No history to export!");
    return;
  }

  const pdf = new jsPDF("p", "mm", "a4");

  // Title
  pdf.setFontSize(18);
  pdf.text("Image Compression History Report", 14, 20);

  // Add statistics
  try {
    const stats = await getStatistics();
    if (!stats.error) {
      pdf.setFontSize(12);
      pdf.text(`Total Files Processed: ${stats.total_files}`, 14, 35);
      pdf.text(`Total Original Size: ${formatFileSize(stats.total_original_size)}`, 14, 43);
      pdf.text(`Total Compressed Size: ${formatFileSize(stats.total_compressed_size)}`, 14, 51);
      pdf.text(`Average Compression Ratio: ${stats.average_compression_ratio}%`, 14, 59);
      pdf.text(`Best Compression Ratio: ${stats.best_compression_ratio}%`, 14, 67);
    }
  } catch (error) {
    console.error('Error getting statistics for PDF:', error);
  }

  // Add table text
  let startY = 80;
  pdf.setFontSize(10);
  history.forEach((row, i) => {
    const date = new Date(row.timestamp).toLocaleDateString();
    const text = `${i + 1}. ${row.filename} | ${date} | Orig: ${formatFileSize(row.original_size)} | Comp: ${formatFileSize(row.compressed_size)} | Ratio: ${row.compression_ratio}% | Quality: ${row.quality}`;
    
    // Handle text wrapping
    const lines = pdf.splitTextToSize(text, 180);
    pdf.text(lines, 14, startY);
    startY += lines.length * 5;
    
    if (startY > 250) { // Add new page if needed
      pdf.addPage();
      startY = 20;
    }
  });

  // Add chart snapshot if there's space or on a new page
  if (startY > 200) {
    pdf.addPage();
    startY = 20;
  }
  
  try {
    const chartCanvas = document.getElementById("historyChart");
    if (chartCanvas) {
      const chartImage = await html2canvas(chartCanvas);
      const chartData = chartImage.toDataURL("image/png");
      pdf.addImage(chartData, "PNG", 14, startY + 10, 180, 100);
    }
  } catch (error) {
    console.error('Error adding chart to PDF:', error);
  }

  // Save PDF
  pdf.save("compression_history_report.pdf");
});

document.addEventListener("DOMContentLoaded", async () => {
  lucide.createIcons(); // replaces all <i data-lucide="...">
  
  // Test backend connection
  await testBackendConnection();
  
  // Load compression methods and update UI
  await loadCompressionMethods();
  
  // Load available dimensions and update UI
  await loadAvailableDimensions();
  
  // Load history from backend when page loads
  loadHistoryFromBackend();
  
  // Load theme preference
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme === "dark") {
    document.body.classList.add("dark");
    themeToggle.textContent = "☀️ Light Mode";
  }
  
  // Modal event listeners
  modalClose.addEventListener('click', closeImageModal);
  closeModalBtn.addEventListener('click', closeImageModal);
  downloadImageBtn.addEventListener('click', downloadCurrentImage);
  
  // Close modal when clicking outside
  imageModal.addEventListener('click', (e) => {
    if (e.target === imageModal) {
      closeImageModal();
    }
  });
  
  // Close modal with Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !imageModal.classList.contains('hidden')) {
      closeImageModal();
    }
  });
});

async function testBackendConnection() {
  try {
    console.log('Testing backend connection...');
    const response = await testConnection();
    console.log('Backend response:', response);
    
    if (response && response.error) {
      console.error('Backend connection failed:', response.error);
      showConnectionError(response.error);
    } else if (response && response.status === 'success') {
      console.log('Backend connected successfully:', response.message);
      console.log('Huffman compression available:', response.huffman_available);
    } else {
      console.error('Unexpected response format:', response);
      showConnectionError('Unexpected response from backend');
    }
  } catch (error) {
    console.error('Error testing backend connection:', error);
    showConnectionError(error.message);
  }
}

function showConnectionError(error) {
  const errorDiv = document.createElement('div');
  errorDiv.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #e74c3c;
    color: white;
    padding: 15px;
    border-radius: 8px;
    z-index: 1000;
    max-width: 300px;
  `;
  errorDiv.innerHTML = `
    <strong>Connection Error</strong><br>
    ${error}<br>
    <small>Please ensure the backend is running</small>
  `;
  document.body.appendChild(errorDiv);
  
  // Auto-remove after 10 seconds
  setTimeout(() => {
    if (errorDiv.parentNode) {
      errorDiv.parentNode.removeChild(errorDiv);
    }
  }, 10000);
}

async function loadCompressionMethods() {
  try {
    const response = await getCompressionMethods();
    if (response.error) {
      console.error('Error loading compression methods:', response.error);
      // Show fallback options
      showFallbackCompressionMethods();
      return;
    }
    
    const compressionMethodSelect = document.getElementById('compressionMethod');
    compressionMethodSelect.innerHTML = ''; // Clear existing options
    
    let hasAvailableMethods = false;
    for (const [key, method] of Object.entries(response.compression_methods)) {
      if (method.available) {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = `${method.name}`;
        compressionMethodSelect.appendChild(option);
        hasAvailableMethods = true;
      }
    }
    
    if (!hasAvailableMethods) {
      showFallbackCompressionMethods();
    } else {
      // Set initial description
      updateCompressionDescription(compressionMethodSelect.value);
    }
  } catch (error) {
    console.error('Error loading compression methods:', error);
    showFallbackCompressionMethods();
  }
}

function showFallbackCompressionMethods() {
  const compressionMethodSelect = document.getElementById('compressionMethod');
  compressionMethodSelect.innerHTML = `
    <option value="jpeg">JPEG Quality (Lossy)</option>
    <option value="huffman">Huffman Coding (Lossless) - May not be available</option>
  `;
  updateCompressionDescription(compressionMethodSelect.value);
}

async function loadAvailableDimensions() {
  try {
    const response = await getAvailableDimensions();
    if (response.error) {
      console.error('Error loading dimensions:', response.error);
      return;
    }
    
    const aspectSelect = document.getElementById('aspect');
    aspectSelect.innerHTML = ''; // Clear existing options
    
    // Add options based on backend response
    for (const [key, description] of Object.entries(response.dimension_descriptions)) {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = description;
      aspectSelect.appendChild(option);
    }
    
    console.log('Loaded dimensions:', response);
  } catch (error) {
    console.error('Error loading dimensions:', error);
  }
}
