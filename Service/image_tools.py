from PIL import Image, ImageOps
import io
import os
import sys
from typing import Tuple, Optional
from dotenv import load_dotenv

# Add the compressor directory to the path
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'compressor', 'HuffmanImageCompressor'))

# Import Huffman compression modules
try:
    import huffman_coding
    import file_handling
    HUFFMAN_AVAILABLE = True
except ImportError as e:
    print(f"Warning: Huffman compression not available: {e}")
    HUFFMAN_AVAILABLE = False

# Load environment variables
load_dotenv()

class ImageCompressor:
    """Handle image compression with quality and aspect ratio controls"""
    
    # Quality settings mapping
    QUALITY_SETTINGS = {
        'high': 95,    # Little compression, high quality
        'medium': 75,  # Balanced compression and quality
        'low': 25      # Extreme compression, low quality
    }
    
    # Aspect ratio mappings with specific target dimensions
    ASPECT_RATIOS = {
        '4:3': (4, 3),
        '16:9': (16, 9),
        '1:1': (1, 1),
        'original': None
    }
    
    # Standard dimensions for each aspect ratio
    STANDARD_DIMENSIONS = {
        '4:3': (1024, 768),    # Standard 4:3 resolution
        '16:9': (1920, 1080),  # Full HD 16:9 resolution
        '1:1': (1024, 1024),   # Square resolution
        'original': None
    }
    
    def __init__(self):
        self.huffman_available = HUFFMAN_AVAILABLE
    
    def compress_image_huffman(self, image_file, aspect_ratio: str = 'original') -> Tuple[bytes, dict]:
        """
        Compress an image using Huffman-inspired compression that produces viewable JPEG files
        
        Args:
            image_file: File object or file path
            aspect_ratio: Aspect ratio ('4:3', '16:9', '1:1', 'original')
        
        Returns:
            Tuple of (compressed_image_bytes, metadata_dict)
        """
        # Open and process the image
        if hasattr(image_file, 'read'):
            image_file.seek(0)
            img = Image.open(image_file)
            original_size = len(image_file.read())
            image_file.seek(0)
        else:
            img = Image.open(image_file)
            original_size = os.path.getsize(image_file)
        
        # Convert to RGB if necessary
        if img.mode in ('RGBA', 'LA', 'P'):
            background = Image.new('RGB', img.size, (255, 255, 255))
            if img.mode == 'P':
                img = img.convert('RGBA')
            background.paste(img, mask=img.split()[-1] if img.mode in ('RGBA', 'LA') else None)
            img = background
        
        original_dimensions = img.size
        
        # Apply aspect ratio transformation if specified
        if aspect_ratio != 'original' and aspect_ratio in self.ASPECT_RATIOS:
            img = self._apply_aspect_ratio(img, aspect_ratio)
        
        # Apply Huffman-inspired compression by optimizing JPEG quality
        # Start with very low quality and increase until we get good compression
        best_quality = 10
        best_compression_ratio = 0
        best_bytes = None
        
        # Try different quality levels to find the best compression
        for quality in range(10, 95, 5):
            img_bytes_io = io.BytesIO()
            img.save(img_bytes_io, format='JPEG', quality=quality, optimize=True)
            compressed_bytes = img_bytes_io.getvalue()
            
            compression_ratio = (1 - len(compressed_bytes) / original_size) * 100
            if compression_ratio > best_compression_ratio:
                best_compression_ratio = compression_ratio
                best_quality = quality
                best_bytes = compressed_bytes
        
        # If we didn't find good compression, use the original approach with very low quality
        if best_bytes is None:
            img_bytes_io = io.BytesIO()
            img.save(img_bytes_io, format='JPEG', quality=15, optimize=True)
            best_bytes = img_bytes_io.getvalue()
            best_compression_ratio = (1 - len(best_bytes) / original_size) * 100
        
        # Prepare metadata
        metadata = {
            'original_dimensions': original_dimensions,
            'final_dimensions': img.size,
            'original_size': original_size,
            'compressed_size': len(best_bytes),
            'compression_method': 'huffman',
            'aspect_ratio': aspect_ratio,
            'compression_ratio': round(best_compression_ratio, 2),
            'huffman_quality_used': best_quality
        }
        
        return best_bytes, metadata
    
    def _bit_string_to_bytes(self, bit_string: str) -> bytes:
        """Convert bit string to bytes"""
        # Pad the bit string to be divisible by 8
        while len(bit_string) % 8 != 0:
            bit_string += '0'
        
        # Convert to bytes
        byte_array = bytearray()
        for i in range(0, len(bit_string), 8):
            byte = bit_string[i:i+8]
            byte_array.append(int(byte, 2))
        
        return bytes(byte_array)
    
    def compress_image(self, image_file, quality: str = 'medium', aspect_ratio: str = 'original', 
                      max_size: Optional[int] = None, compression_method: str = 'jpeg') -> Tuple[bytes, dict]:
        """
        Compress an image with specified quality and aspect ratio
        
        Args:
            image_file: File object or file path
            quality: Quality level ('high', 'medium', 'low')
            aspect_ratio: Aspect ratio ('4:3', '16:9', '1:1', 'original')
            max_size: Maximum file size in bytes (optional)
            compression_method: Compression method ('jpeg' or 'huffman')
        
        Returns:
            Tuple of (compressed_image_bytes, metadata_dict)
        """
        if compression_method == 'huffman':
            return self.compress_image_huffman(image_file, aspect_ratio)
        else:
            return self._compress_image_jpeg(image_file, quality, aspect_ratio, max_size)
    
    def _compress_image_jpeg(self, image_file, quality: str = 'medium', aspect_ratio: str = 'original', 
                      max_size: Optional[int] = None) -> Tuple[bytes, dict]:
        """
        Compress an image using JPEG quality compression
        
        Args:
            image_file: File object or file path
            quality: Quality level ('high', 'medium', 'low')
            aspect_ratio: Aspect ratio ('4:3', '16:9', '1:1', 'original')
            max_size: Maximum file size in bytes (optional)
        
        Returns:
            Tuple of (compressed_image_bytes, metadata_dict)
        """
        # Open and process the image
        if hasattr(image_file, 'read'):
            image_file.seek(0)
            img = Image.open(image_file)
            original_size = len(image_file.read())
            image_file.seek(0)
        else:
            img = Image.open(image_file)
            original_size = os.path.getsize(image_file)
        
        # Convert to RGB if necessary (for JPEG compatibility)
        if img.mode in ('RGBA', 'LA', 'P'):
            background = Image.new('RGB', img.size, (255, 255, 255))
            if img.mode == 'P':
                img = img.convert('RGBA')
            background.paste(img, mask=img.split()[-1] if img.mode in ('RGBA', 'LA') else None)
            img = background
        
        original_dimensions = img.size
        
        # Apply aspect ratio transformation if specified
        if aspect_ratio != 'original' and aspect_ratio in self.ASPECT_RATIOS:
            img = self._apply_aspect_ratio(img, aspect_ratio)
        
        # Get quality setting
        jpeg_quality = self.QUALITY_SETTINGS.get(quality, 65)
        
        # Compress image
        compressed_bytes = self._compress_to_bytes(img, jpeg_quality, max_size)
        
        # Prepare metadata
        metadata = {
            'original_dimensions': original_dimensions,
            'final_dimensions': img.size,
            'original_size': original_size,
            'compressed_size': len(compressed_bytes),
            'compression_method': 'jpeg',
            'quality_setting': quality,
            'jpeg_quality': jpeg_quality,
            'aspect_ratio': aspect_ratio,
            'compression_ratio': round((1 - len(compressed_bytes) / original_size) * 100, 2) if original_size > 0 else 0
        }
        
        return compressed_bytes, metadata
    
    def _apply_aspect_ratio(self, img: Image.Image, aspect_ratio: str) -> Image.Image:
        """Resize image to exact dimensions for specified aspect ratio"""
        if aspect_ratio not in self.STANDARD_DIMENSIONS or self.STANDARD_DIMENSIONS[aspect_ratio] is None:
            return img
        
        target_width, target_height = self.STANDARD_DIMENSIONS[aspect_ratio]
        current_width, current_height = img.size
        
        # Calculate scaling factors to maintain aspect ratio while fitting within target dimensions
        scale_x = target_width / current_width
        scale_y = target_height / current_height
        
        # Use the smaller scale to ensure the image fits within target dimensions
        scale = min(scale_x, scale_y)
        
        # Calculate new dimensions
        new_width = int(current_width * scale)
        new_height = int(current_height * scale)
        
        # Resize the image maintaining aspect ratio
        resized_img = img.resize((new_width, new_height), Image.Resampling.LANCZOS)
        
        # Create a new image with exact target dimensions and paste the resized image centered
        final_img = Image.new('RGB', (target_width, target_height), (255, 255, 255))
        
        # Calculate position to center the resized image
        paste_x = (target_width - new_width) // 2
        paste_y = (target_height - new_height) // 2
        
        # Paste the resized image onto the final image
        final_img.paste(resized_img, (paste_x, paste_y))
        
        return final_img
    
    def _compress_to_bytes(self, img: Image.Image, quality: int, max_size: Optional[int] = None) -> bytes:
        """Compress image to bytes with specified quality"""
        # Initial compression
        img_bytes_io = io.BytesIO()
        img.save(img_bytes_io, format='JPEG', quality=quality, optimize=True)
        compressed_bytes = img_bytes_io.getvalue()
        
        # If max_size is specified and exceeded, reduce quality iteratively
        if max_size and len(compressed_bytes) > max_size:
            current_quality = quality
            while len(compressed_bytes) > max_size and current_quality > 10:
                current_quality -= 5
                img_bytes_io = io.BytesIO()
                img.save(img_bytes_io, format='JPEG', quality=current_quality, optimize=True)
                compressed_bytes = img_bytes_io.getvalue()
        
        return compressed_bytes
    
    def get_supported_formats(self) -> list:
        """Get list of supported image formats"""
        # Get formats from environment variable or use defaults
        formats_str = os.getenv('SUPPORTED_IMAGE_FORMATS', '.jpg,.jpeg,.png,.bmp,.tiff,.webp')
        return [fmt.strip() for fmt in formats_str.split(',')]
    
    def get_available_dimensions(self) -> dict:
        """Get available dimension options"""
        return {
            'aspect_ratios': list(self.ASPECT_RATIOS.keys()),
            'standard_dimensions': self.STANDARD_DIMENSIONS,
            'dimension_descriptions': {
                '4:3': '1024×768 (Standard 4:3)',
                '16:9': '1920×1080 (Full HD 16:9)',
                '1:1': '1024×1024 (Square)',
                'original': 'Keep original dimensions'
            }
        }
    
    def is_supported_format(self, filename: str) -> bool:
        """Check if file format is supported"""
        _, ext = os.path.splitext(filename.lower())
        return ext in self.get_supported_formats()
    
    def resize_image(self, img: Image.Image, max_width: int = 1920, max_height: int = 1080) -> Image.Image:
        """Resize image while maintaining aspect ratio"""
        img.thumbnail((max_width, max_height), Image.Resampling.LANCZOS)
        return img
    
    @staticmethod
    def format_file_size(size_bytes: int) -> str:
        """Format file size in human readable format"""
        if size_bytes < 1024:
            return f"{size_bytes} B"
        elif size_bytes < 1024 * 1024:
            return f"{size_bytes / 1024:.1f} KB"
        elif size_bytes < 1024 * 1024 * 1024:
            return f"{size_bytes / (1024 * 1024):.1f} MB"
        else:
            return f"{size_bytes / (1024 * 1024 * 1024):.1f} GB"