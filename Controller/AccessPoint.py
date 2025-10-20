from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
import os
import io
import base64
from datetime import datetime
from dotenv import load_dotenv
import sys

# Add compressor directory to path
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'compressor', 'HuffmanImageCompressor'))

from Service.arrangeFiles import create_deque
from Service.quicksort import quickSort
from Service.history_db import HistoryManager
from Service.image_tools import ImageCompressor
from Service.merge_sort import merge_sort_by_date, merge_sort_by_size, merge_sort_by_compression_ratio

# Import Huffman compression modules
try:
    from compressor.HuffmanImageCompressor import huffman_coding, file_handling
    HUFFMAN_AVAILABLE = True
except ImportError as e:
    print(f"Warning: Huffman compression modules not available: {e}")
    HUFFMAN_AVAILABLE = False

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend communication
history_manager = HistoryManager()
image_compressor = ImageCompressor()

@app.route('/')
def home():
    return jsonify({"message": "Welcome to my Flask API!"})

@app.route('/test-connection', methods=['GET'])
def test_connection():
    """Test endpoint to verify backend-frontend connection"""
    return jsonify({
        "status": "success",
        "message": "Backend is running and connected",
        "huffman_available": HUFFMAN_AVAILABLE,
        "compression_methods": {
            "jpeg": True,
            "huffman": HUFFMAN_AVAILABLE and image_compressor.huffman_available
        }
    }), 200

@app.route('/hello/<name>', methods=['GET'])
def hello(name):
    return jsonify({"message": f"Hello, {name}!"})

@app.route('/upload-images/<quality>/<maxSize>/<resize>/<compression_method>', methods=['POST'])
def upload_images(quality, maxSize, resize, compression_method='jpeg'):
    if 'images' not in request.files:
        return jsonify({'error' : 'No images part in the request'}), 400
    
    image_files = request.files.getlist('images')
    if not image_files:
        return jsonify({'error' : 'No images selected for upload'}), 400
    
    # Get custom output folder from headers
    custom_output_folder = request.headers.get('X-Output-Folder', '')
    
    # Ensure Inputs and Outputs directories exist
    inputs_dir = os.path.join(os.path.dirname(__file__), '..', 'compressor', 'HuffmanImageCompressor', 'IO', 'Inputs')
    
    # Use custom output folder if provided, otherwise use default
    if custom_output_folder and os.path.exists(custom_output_folder):
        outputs_dir = custom_output_folder
    else:
        outputs_dir = os.path.join(os.path.dirname(__file__), '..', 'compressor', 'HuffmanImageCompressor', 'IO', 'Outputs')
    
    os.makedirs(inputs_dir, exist_ok=True)
    os.makedirs(outputs_dir, exist_ok=True)
    
    uploaded_fileSize = []
    for file in image_files:
        size = len(file.read())
        file.seek(0)  # reset pointer
        uploaded_fileSize.append(size)
        
    uploaded_files = []
    for fileAll in image_files:
          uploaded_files.append(fileAll)
    
    quickSort(uploaded_files,uploaded_fileSize,0,len(uploaded_fileSize) - 1)  
    created_dequeue = create_deque(uploaded_files)   
    fileNameDequeue = create_deque(uploaded_fileSize) 
    
    # Process each image with compression and history tracking
    processed_files = []
    for i, file in enumerate(uploaded_files):
        try:
            # Save original file to Inputs folder
            input_filename = f"uploaded_{file.filename}"
            input_path = os.path.join(inputs_dir, input_filename)
            file.seek(0)
            with open(input_path, 'wb') as input_file:
                input_file.write(file.read())
            file.seek(0)
            
            # Compress image with specified quality, aspect ratio, and compression method
            compressed_bytes, metadata = image_compressor.compress_image(
                file, quality=quality, aspect_ratio=resize, compression_method=compression_method
            )
            
            # Save compressed file to Outputs folder
            base_name = os.path.splitext(file.filename)[0]
            if compression_method == 'huffman':
                output_filename = f"{base_name}_huffman_compressed.bin"
            else:
                output_filename = f"{base_name}_compressed.jpg"
            output_path = os.path.join(outputs_dir, output_filename)
            
            with open(output_path, 'wb') as output_file:
                output_file.write(compressed_bytes)
            
            # Add to history
            history_record = history_manager.add_compression_record(
                filename=file.filename,
                original_size=metadata['original_size'],
                compressed_size=metadata['compressed_size'],
                quality=quality,
                aspect_ratio=resize,
                compression_method=compression_method
            )
            
            # Prepare response data
            processed_files.append({
                'filename': file.filename,
                'original_size': metadata['original_size'],
                'compressed_size': metadata['compressed_size'],
                'compression_ratio': metadata['compression_ratio'],
                'compression_method': metadata.get('compression_method', compression_method),
                'original_dimensions': metadata['original_dimensions'],
                'final_dimensions': metadata['final_dimensions'],
                'compressed_data': base64.b64encode(compressed_bytes).decode('utf-8'),
                'input_path': input_path,
                'output_path': output_path
            })
            
        except Exception as e:
            processed_files.append({
                'filename': file.filename,
                'error': f'Processing failed: {str(e)}'
            })
    
    return jsonify({
        "message": "Images processed successfully",
        "processed_files": processed_files,
        "total_files": len(processed_files)
    }), 200

@app.route('/history', methods=['GET'])
def get_history():
    """Get compression history with optional sorting"""
    sort_by = request.args.get('sort_by', 'date')  # date, size, compression_ratio
    order = request.args.get('order', 'desc')  # asc, desc
    
    try:
        history = history_manager.get_all_history()
        
        # Apply merge sort based on sort criteria
        ascending = order == 'asc'
        if sort_by == 'date':
            sorted_history = merge_sort_by_date(history, ascending)
        elif sort_by == 'size':
            sorted_history = merge_sort_by_size(history, ascending)
        elif sort_by == 'compression_ratio':
            sorted_history = merge_sort_by_compression_ratio(history, ascending)
        else:
            sorted_history = history
        
        return jsonify({
            "history": sorted_history,
            "total_records": len(sorted_history),
            "sort_by": sort_by,
            "order": order
        }), 200
    except Exception as e:
        return jsonify({"error": f"Failed to retrieve history: {str(e)}"}), 500

@app.route('/history/statistics', methods=['GET'])
def get_history_statistics():
    """Get compression statistics"""
    try:
        stats = history_manager.get_statistics()
        return jsonify(stats), 200
    except Exception as e:
        return jsonify({"error": f"Failed to get statistics: {str(e)}"}), 500

@app.route('/history/clear', methods=['DELETE'])
def clear_history():
    """Clear all compression history"""
    try:
        history_manager.clear_history()
        return jsonify({"message": "History cleared successfully"}), 200
    except Exception as e:
        return jsonify({"error": f"Failed to clear history: {str(e)}"}), 500

@app.route('/quality-options', methods=['GET'])
def get_quality_options():
    """Get available quality options"""
    return jsonify({
        "quality_options": list(ImageCompressor.QUALITY_SETTINGS.keys()),
        "quality_settings": ImageCompressor.QUALITY_SETTINGS
    }), 200

@app.route('/aspect-ratios', methods=['GET'])
def get_aspect_ratios():
    """Get available aspect ratio options"""
    ratios = {k: v for k, v in ImageCompressor.ASPECT_RATIOS.items() if v is not None}
    ratios['original'] = 'Keep original aspect ratio'
    
    return jsonify({
        "aspect_ratios": list(ImageCompressor.ASPECT_RATIOS.keys()),
        "aspect_ratio_details": ratios
    }), 200

@app.route('/supported-formats', methods=['GET'])
def get_supported_formats():
    """Get supported image formats"""
    return jsonify({
        "supported_formats": image_compressor.get_supported_formats()
    }), 200

@app.route('/available-dimensions', methods=['GET'])
def get_available_dimensions():
    """Get available dimension options"""
    return jsonify(image_compressor.get_available_dimensions()), 200

@app.route('/compression-methods', methods=['GET'])
def get_compression_methods():
    """Get available compression methods"""
    methods = {
        "jpeg": {
            "name": "JPEG Quality Compression",
            "description": "Lossy compression with quality control",
            "available": True
        },
        "huffman": {
            "name": "Huffman Coding",
            "description": "Lossless compression using Huffman coding",
            "available": HUFFMAN_AVAILABLE and image_compressor.huffman_available
        }
    }
    
    return jsonify({
        "compression_methods": methods,
        "default_method": "jpeg"
    }), 200

@app.route('/compress-huffman', methods=['POST'])
def compress_huffman():
    """Huffman compression endpoint that produces viewable image files"""
    if not HUFFMAN_AVAILABLE:
        return jsonify({'error': 'Huffman compression is not available'}), 400
    
    if 'images' not in request.files:
        return jsonify({'error': 'No images part in the request'}), 400
    
    image_files = request.files.getlist('images')
    if not image_files:
        return jsonify({'error': 'No images selected for upload'}), 400
    
    # Get custom output folder from headers
    custom_output_folder = request.headers.get('X-Output-Folder', '')
    
    # Ensure Inputs and Outputs directories exist
    inputs_dir = os.path.join(os.path.dirname(__file__), '..', 'compressor', 'HuffmanImageCompressor', 'IO', 'Inputs')
    
    # Use custom output folder if provided, otherwise use default
    if custom_output_folder and os.path.exists(custom_output_folder):
        outputs_dir = custom_output_folder
    else:
        outputs_dir = os.path.join(os.path.dirname(__file__), '..', 'compressor', 'HuffmanImageCompressor', 'IO', 'Outputs')
    
    os.makedirs(inputs_dir, exist_ok=True)
    os.makedirs(outputs_dir, exist_ok=True)
    
    processed_files = []
    
    for file in image_files:
        try:
            # Read file content
            file.seek(0)
            file_content = file.read()
            file.seek(0)
            
            # Save to Inputs folder
            input_filename = f"uploaded_{file.filename}"
            input_path = os.path.join(inputs_dir, input_filename)
            with open(input_path, 'wb') as input_file:
                input_file.write(file_content)
            
            # Create output filename (JPEG format for viewable image)
            base_name = os.path.splitext(file.filename)[0]
            output_filename = f"{base_name}_huffman_compressed.jpg"
            output_path = os.path.join(outputs_dir, output_filename)
            
            # Use the image compressor with Huffman method
            compressed_bytes, metadata = image_compressor.compress_image(
                file, quality='medium', aspect_ratio='original', compression_method='huffman'
            )
            
            # Save the compressed image to outputs folder
            with open(output_path, 'wb') as output_file:
                output_file.write(compressed_bytes)
            
            # Add to history
            history_record = history_manager.add_compression_record(
                filename=file.filename,
                original_size=metadata['original_size'],
                compressed_size=metadata['compressed_size'],
                quality='huffman',
                aspect_ratio='original',
                compression_method='huffman'
            )
            
            processed_files.append({
                'filename': file.filename,
                'original_size': metadata['original_size'],
                'compressed_size': metadata['compressed_size'],
                'compression_ratio': metadata['compression_ratio'],
                'compression_method': 'huffman',
                'original_dimensions': metadata['original_dimensions'],
                'final_dimensions': metadata['final_dimensions'],
                'compressed_data': base64.b64encode(compressed_bytes).decode('utf-8'),
                'input_path': input_path,
                'output_path': output_path
            })
                
        except Exception as e:
            processed_files.append({
                'filename': file.filename,
                'error': f'Huffman compression failed: {str(e)}'
            })
    
    return jsonify({
        "message": "Huffman compression completed",
        "processed_files": processed_files,
        "total_files": len(processed_files)
    }), 200

def huffman_compress_image(input_path, output_path):
    """Helper function for Huffman compression"""
    try:
        # Read image as bit string
        image_bit_string = file_handling.read_image_bit_string(input_path)
        
        # Compress using Huffman coding
        compressed_image_bit_string = huffman_coding.compress(image_bit_string)
        
        # Save compressed file
        file_handling.write_image(compressed_image_bit_string, output_path)
        
        return len(image_bit_string), len(compressed_image_bit_string)
        
    except Exception as e:
        print(f"Error in Huffman compression: {e}")
        return None, None
    
    
if __name__ == '__main__':
    # Get configuration from environment variables
    host = os.getenv('FLASK_HOST', '127.0.0.1')
    port = int(os.getenv('FLASK_PORT', 5000))
    debug = os.getenv('FLASK_DEBUG', 'True').lower() == 'true'
    
    app.run(host=host, port=port, debug=debug)
