"""factory/integrate.py --verify-only passes on the template's empty seed and still rejects bad manifests."""
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def verify(factory_dir: Path) -> subprocess.CompletedProcess:
    return subprocess.run([sys.executable, str(factory_dir / "integrate.py"), "--verify-only"],
                          capture_output=True, text=True, check=False)


class FactoryVerifyTest(unittest.TestCase):
    def test_fresh_template_seed_passes(self):
        r = verify(ROOT / "factory")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("Factory Verify PASS: 0 projects", r.stdout)

    def _copy(self):
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp)
        shutil.copytree(ROOT / "factory", tmp / "factory")
        return tmp / "factory"

    def test_missing_state_still_fails(self):
        fd = self._copy()
        (fd / "state.json").unlink()
        r = verify(fd)
        self.assertEqual(r.returncode, 1)
        self.assertIn("Missing factory/state.json", r.stdout)

    def test_colliding_paths_still_fail(self):
        fd = self._copy()
        proj = {"owned_path": "labs/a", "wave": 1, "track": "lab"}
        m = json.loads((fd / "manifest.json").read_text())
        m["projects"] = [dict(proj, id="p1", branch="b1"), dict(proj, id="p2", branch="b2")]
        m["project_count"] = 2
        (fd / "manifest.json").write_text(json.dumps(m))
        s = {"by_id": {"p1": {"status": "pending"}, "p2": {"status": "pending"}}}
        (fd / "state.json").write_text(json.dumps(s))
        r = verify(fd)
        self.assertEqual(r.returncode, 1)
        self.assertIn("Colliding owned_path: labs/a", r.stdout)


if __name__ == "__main__":
    unittest.main()
