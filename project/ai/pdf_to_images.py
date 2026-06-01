import sys
import os
import json
import fitz # PyMuPDF

# Usage: python pdf_to_images.py <pdf_path> <out_dir>
if __name__ == '__main__':
    pdf_path = sys.argv[1]
    out_dir = sys.argv[2] if len(sys.argv)>2 else os.path.dirname(pdf_path)
    base = os.path.splitext(os.path.basename(pdf_path))[0]
    images = []
    try:
        doc = fitz.open(pdf_path)
        if len(doc) == 0:
            raise ValueError("The uploaded PDF has 0 pages.")
        
        # Extract the first page at 2.0x resolution for sharp diagnostic details
        page = doc.load_page(0)
        zoom = 2.0
        mat = fitz.Matrix(zoom, zoom)
        pix = page.get_pixmap(matrix=mat)
        
        outname = f"{base}_page_1.jpg"
        outpath = os.path.join(out_dir, outname)
        pix.save(outpath)
        images.append(outname)
        doc.close()
        
        print(json.dumps({ 'images': images }))
    except Exception as e:
        print(json.dumps({ 'error': str(e) }))
