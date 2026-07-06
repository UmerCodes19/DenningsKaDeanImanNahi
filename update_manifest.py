import os
import json

base_dir = r"c:\Users\02-131232-108\Desktop\uni hunt\site\images"
manifest_path = r"c:\Users\02-131232-108\Desktop\uni hunt\site\images_manifest.js"

categories = ["campus", "facilities", "student_life", "library"]

def generate_manifest():
    manifest = {}
    
    if not os.path.exists(base_dir):
        print("Images directory not found.")
        return
        
    for uni in os.listdir(base_dir):
        uni_path = os.path.join(base_dir, uni)
        if not os.path.isdir(uni_path):
            continue
            
        manifest[uni] = {}
        
        # Check if category subfolders exist
        has_subdirs = any(os.path.isdir(os.path.join(uni_path, c)) for c in categories)
        
        if has_subdirs:
            # Category folders exist -> Scan inside them
            for cat in categories:
                cat_path = os.path.join(uni_path, cat)
                manifest[uni][cat] = None
                
                if os.path.exists(cat_path) and os.path.isdir(cat_path):
                    files = os.listdir(cat_path)
                    img_file = next((f for f in files if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp', '.gif'))), None)
                    if img_file:
                        # Path relative to the uni folder: "campus/images.jpg"
                        manifest[uni][cat] = f"{cat}/{img_file}"
        else:
            # No category folders -> Scan directly inside the uni folder
            files = sorted([f for f in os.listdir(uni_path) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp', '.gif'))])
            for idx, cat in enumerate(categories):
                if idx < len(files):
                    # Path relative to the uni folder: "images.jpg"
                    manifest[uni][cat] = files[idx]
                else:
                    manifest[uni][cat] = None

    # Write as global JS variable
    with open(manifest_path, "w", encoding="utf-8") as f:
        f.write("// Auto-generated image manifest\n")
        f.write(f"window.UNIVERSITY_IMAGES = {json.dumps(manifest, indent=4)};\n")
    print(f"Manifest successfully written to: {manifest_path}")

if __name__ == "__main__":
    generate_manifest()
