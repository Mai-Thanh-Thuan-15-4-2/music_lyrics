"""Verify the approved falling-dust MP4 without overwriting the earlier wheel report."""
from pathlib import Path
import importlib.util
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('full_export_check',ROOT/'tools/verify_full_wheel_export.py')
checker=importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)
checker.VIDEO=checker.OUT/'Tet Nay Co Nhau - Falling Flower 1080p60.mp4'
checker.REPORT_NAME='falling-final-export-verification.json'
checker.SAMPLE_PREFIX='falling-final-export-'
if __name__=='__main__':checker.main()
