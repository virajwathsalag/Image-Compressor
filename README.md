# 📦 Image Compressor Tool

A **Unified Image Compression Application** that combines **Huffman Coding (lossless compression)** and **JPEG Quality Compression (lossy compression)** in a single Electron-based desktop application.  
The project features a **Flask API backend** and an **Electron frontend** for a modern, cross-platform desktop experience.  

---

## 🚀 Features  

- **Dual Compression Methods**: 
  - **Huffman Coding**: Lossless compression using binary tree algorithms
  - **JPEG Quality**: Lossy compression with quality control
- **Batch Compression**: Compress multiple images at once  
- **Compression History Tracker**: View details like file name, original size, compressed size, compression method, and date  
- **Cross-Platform Desktop App**: Electron-based GUI for Windows, macOS, and Linux
- **Performance Metrics**: Compression ratio, time taken, and storage saved  
- **Export Capabilities**: Export history as CSV or PDF reports
- **Interactive Charts**: Visualize compression statistics

---

## 🛠️ Tech Stack  

### Backend  
- **Flask** (Python REST API)  
- **Pillow** – Image processing  
- **heapq** – Huffman Tree construction  
- **collections.Counter** – Frequency analysis  
- **collections.deque** – Queue for batch/history  
- **JSON / MongoDB** – History persistence  

### Frontend  
- **Electron** – Cross-platform desktop app
- **HTML/CSS/JavaScript** – Modern UI with Chart.js
- **Lucide Icons** – Beautiful icon set

### Algorithms Used  
- Huffman Coding (encoding/decoding)  
- Huffman Tree Construction (min-heap)  
- QuickSort (sorting images by size)  
- MergeSort (sorting history)  
- Queue operations (batch/history management)  

---

## 📂 Project Structure  

```
Image-Compressor-Tool/
│── Controller/             # Flask API endpoints
│   ├── AccessPoint.py      # Main Flask app
│
│── Service/                # Core services
│   ├── image_tools.py      # Image compression logic
│   ├── history_db.py       # Database management
│   ├── quicksort.py        # Sorting algorithms
│   └── merge_sort.py       # Merge sort implementation
│
│── compressor/             # Huffman compression core
│   └── HuffmanImageCompressor/
│       ├── huffman_coding.py    # Huffman algorithm
│       ├── file_handling.py     # File I/O utilities
│       └── image_compressor.py  # Image processing
│
│── Frontend/               # Electron desktop app
│   ├── main.js             # Electron main process
│   ├── preload.js          # API bridge
│   ├── config.js           # Configuration
│   └── renderers/          # UI components
│       ├── index.html      # Main UI
│       ├── index.js        # Frontend logic
│       └── styles.css      # Styling
│
│── app.py                  # Unified application launcher
│── start_app.bat           # Windows launcher
│── start_app.sh            # Unix/Linux/Mac launcher
│── requirements.txt        # Python dependencies
│── package.json            # Node.js dependencies
│── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- **Python 3.8+** with pip
- **Node.js 16+** with npm
- **Git** (for cloning the repository)

### Installation & Running

#### Option 1: Automated Setup (Recommended)
```bash
# Clone the repository
git clone <repository-url>
cd Image-Compressor-Tool

# Windows
start_app.bat

# Unix/Linux/Mac
./start_app.sh
```

#### Option 2: Manual Setup
```bash
# 1. Clone the repository
git clone <repository-url>
cd Image-Compressor-Tool

# 2. Install Python dependencies
pip install -r requirements.txt

# 3. Install Node.js dependencies
cd Frontend
npm install
cd ..

# 4. Start the application
python app.py
```

### Using the Application
1. **Launch**: Run the application using one of the methods above
2. **Upload**: Select one or more images using the file picker
3. **Configure**: Choose compression method (JPEG or Huffman), quality, and aspect ratio
4. **Compress**: Click the "Compress" button to process your images
5. **View Results**: See compression statistics and download compressed images
6. **History**: View compression history with sorting and export options

---

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the project root:
```env
# Flask Configuration
FLASK_HOST=127.0.0.1
FLASK_PORT=5000
FLASK_DEBUG=False

# MongoDB Configuration (Optional)
MONGODB_CONNECTION_STRING=mongodb://localhost:27017/
MONGODB_DATABASE_NAME=image_compressor
MONGODB_COLLECTION_NAME=compression_history

# Image Processing
SUPPORTED_IMAGE_FORMATS=.jpg,.jpeg,.png,.bmp,.tiff,.webp
MAX_FILE_SIZE_MB=50
```

---

## 📊 Compression Methods

### JPEG Quality Compression (Lossy)
- **Best for**: Photos, complex images
- **Quality levels**: High (85%), Medium (65%), Low (45%)
- **Aspect ratios**: Original, 4:3, 16:9, 1:1
- **File size**: Significantly reduced
- **Quality**: Some loss, but visually acceptable

### Huffman Coding (Lossless)
- **Best for**: Simple images, graphics, text
- **Compression**: Based on frequency analysis
- **Quality**: No loss, perfect reconstruction
- **File size**: Moderate reduction
- **Compatibility**: Requires decompression to view

---

## 🛠️ Development

### Running in Development Mode
```bash
# Terminal 1: Start Flask backend
cd Image-Compressor-Tool
python -m Controller.AccessPoint

# Terminal 2: Start Electron frontend
cd Frontend
npm start
```

### Project Structure Details
- **Controller/**: Flask API endpoints and routing
- **Service/**: Core business logic and utilities
- **compressor/**: Huffman compression algorithms
- **Frontend/**: Electron desktop application
- **app.py**: Unified launcher script

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **PIL (Pillow)** for image processing
- **Flask** for the REST API framework
- **Electron** for cross-platform desktop capabilities
- **Chart.js** for data visualization
- **Lucide** for beautiful icons