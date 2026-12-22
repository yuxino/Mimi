import hashlib
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import packs


class ModelPackTests(unittest.TestCase):
    def test_explicit_install_remove_and_isolation(self):
        data = b"fixture"
        record = ("test.bin", "https://example.invalid/test.bin", len(data), len(data),
                  hashlib.sha256(data).hexdigest())
        with tempfile.TemporaryDirectory() as temporary, patch.dict(packs.PACKS, {"a": [record], "b": [record]}, clear=True):
            root = Path(temporary)
            with patch.object(packs, "download", side_effect=lambda url, dest, size: dest.write_bytes(data)) as download:
                self.assertFalse(packs.status(root)["a"]["installed"])
                self.assertEqual(download.call_count, 0)
                packs.install(root, "a")
                packs.install(root, "b")
                packs.install(root, "a")
                self.assertEqual(download.call_count, 2)
                self.assertTrue(packs.status(root)["a"]["installed"])
                packs.remove(root, "a")
                self.assertFalse(packs.status(root)["a"]["installed"])
                self.assertTrue(packs.status(root)["b"]["installed"])
                packs.install(root, "a")
                self.assertEqual(download.call_count, 3)

    def test_corrupt_download_not_exposed(self):
        with tempfile.TemporaryDirectory() as temp, patch.dict(packs.PACKS, {"a": [
            ("test.bin", "https://example.invalid/test.bin", 3, 3, hashlib.sha256(b"yes").hexdigest())
        ]}, clear=True):
            root = Path(temp)
            with patch.object(packs, "download", side_effect=lambda url, dest, size: dest.write_bytes(b"bad")):
                with self.assertRaises(ValueError):
                    packs.install(root, "a")
            self.assertEqual(list(root.iterdir()), [])

    def test_remove_does_not_follow_symlink(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "unrelated").mkdir()
            (root / "asr-tiny").symlink_to(root / "unrelated", target_is_directory=True)
            with self.assertRaises(ValueError):
                packs.remove(root, "asr-tiny")
            self.assertTrue((root / "unrelated").exists())


if __name__ == '__main__':
    unittest.main()
