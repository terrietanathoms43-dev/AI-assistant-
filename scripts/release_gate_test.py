import unittest
from release_gate import verify_checks, verify_upgrade, REQUIRED
SHA = "a"*40
def marker(code, signer="a", digest="b"):
    return f"BUBBLI_ANDROID_UPDATE_V1 versionCode={code} versionName=0.1.15 signerSha256={signer*64} apkSha256={digest*64}"
class ReleaseTests(unittest.TestCase):
    def test_checks(self):
        runs=[dict(id=i,name=n,head_sha=SHA,event="push",conclusion="success") for i,n in enumerate(REQUIRED)]
        verify_checks(runs,SHA)
        with self.assertRaises(ValueError): verify_checks(runs[:-1],SHA)
        with self.assertRaises(ValueError): verify_checks(runs,"b"*40)
        with self.assertRaises(ValueError): verify_checks(runs+[dict(runs[0],id=999,conclusion="failure")],SHA)
    def test_upgrade(self):
        baseline=[dict(tag_name="android-preview-1-1",prerelease=True,draft=False,body=marker(15),assets=[dict(name="Bubbli-Android-preview.apk",state="uploaded",digest="sha256:"+"b"*64)])]
        self.assertTrue(verify_upgrade(baseline,marker(16)))
        for invalid in (marker(15),marker(14),marker(16,"c"),marker(16)+"\n"+marker(16)):
            with self.assertRaises(ValueError): verify_upgrade(baseline,invalid)
        with self.assertRaises(ValueError): verify_upgrade([],marker(16))
if __name__=="__main__": unittest.main()
