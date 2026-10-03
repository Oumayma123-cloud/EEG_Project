"""
Google Colab Environment Setup & Hardware Verification Script for EEG_Project.
"""
import os
import sys

def check_colab_environment():
    print("=" * 70)
    print("🔍 VERIFYING GOOGLE COLAB EXECUTION ENVIRONMENT")
    print("=" * 70)
    
    # Check if running inside Google Colab
    in_colab = 'google.colab' in sys.modules
    print(f"📌 Running in Google Colab: {'YES ✅' if in_colab else 'NO (Local Environment) 💻'}")
    
    # Check TensorFlow GPU Acceleration
    try:
        import tensorflow as tf
        gpus = tf.config.list_physical_devices('GPU')
        if gpus:
            print(f"🚀 GPU Detected and Enabled: {len(gpus)} GPU(s) available")
            for gpu in gpus:
                print(f"   └─ {gpu}")
            # Enable Memory Growth for GPU
            for gpu in gpus:
                try:
                    tf.config.experimental.set_memory_growth(gpu, True)
                except Exception:
                    pass
        else:
            print("⚠️ No GPU detected by TensorFlow. Execution will fallback to CPU.")
    except Exception as e:
        print(f"❌ Error checking TensorFlow GPU: {e}")
        
    # Check Python Environment & Dependencies
    print(f"🐍 Python Version: {sys.version.split()[0]}")
    
    # Check Workspace Directory Structure
    req_dirs = ["data", "data/preprocessed", "data/preprocessed_patient_split", "models"]
    for d in req_dirs:
        os.makedirs(d, exist_ok=True)
        print(f"📁 Directory verified: {d}/")

    print("=" * 70)
    print("✅ Environment check completed successfully!")
    print("=" * 70)

if __name__ == "__main__":
    check_colab_environment()
