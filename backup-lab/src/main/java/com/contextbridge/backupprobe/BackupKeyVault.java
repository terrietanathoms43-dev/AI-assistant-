package com.contextbridge.backupprobe;

import android.app.KeyguardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Optional credential-gated, local-only wrapping. Never used by periodic detection. */
final class BackupKeyVault {
    private static final String ALIAS="bubbli.backup.wrap.v1", PREFS="backup-vault-v1", BLOB="wrapped";
    private static final byte[] AAD="bubbli-backup-root-v1".getBytes(StandardCharsets.UTF_8);
    private BackupKeyVault(){}
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences(PREFS,Context.MODE_PRIVATE);}
    static boolean has(Context c){return prefs(c).contains(BLOB);}
    static boolean secure(Context c){KeyguardManager km=c.getSystemService(KeyguardManager.class);return km!=null&&km.isDeviceSecure();}
    private static KeyStore store()throws Exception{KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);return ks;}
    private static SecretKey wrappingKey(boolean create)throws Exception{
        KeyStore ks=store();
        if(ks.containsAlias(ALIAS))return (SecretKey)ks.getKey(ALIAS,null);
        if(!create)throw new java.security.KeyStoreException("Saved key unavailable");
        KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
        KeyGenParameterSpec.Builder b=new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setRandomizedEncryptionRequired(true).setUserAuthenticationRequired(true);
        if(Build.VERSION.SDK_INT>=30)b.setUserAuthenticationParameters(120,KeyProperties.AUTH_DEVICE_CREDENTIAL);
        else b.setUserAuthenticationValidityDurationSeconds(120);
        gen.init(b.build());return gen.generateKey();
    }
    static void save(Context c,byte[] root)throws Exception{
        if(!secure(c)||root.length!=32)throw new java.security.GeneralSecurityException("Device lock required");
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,wrappingKey(true));cipher.updateAAD(AAD);
        byte[] encrypted=cipher.doFinal(root);
        try{
            byte[] iv=cipher.getIV();if(iv.length!=12)throw new java.security.GeneralSecurityException("Unexpected nonce");
            byte[] blob=new byte[iv.length+encrypted.length];System.arraycopy(iv,0,blob,0,iv.length);System.arraycopy(encrypted,0,blob,iv.length,encrypted.length);
            try{if(!prefs(c).edit().putString(BLOB,Base64.encodeToString(blob,Base64.NO_WRAP)).commit())throw new java.io.IOException("Unable to save wrapped key");}
            finally{Arrays.fill(blob,(byte)0);}
        }finally{Arrays.fill(encrypted,(byte)0);}
    }
    static byte[] load(Context c)throws Exception{
        if(!secure(c))throw new java.security.GeneralSecurityException("Device lock required");
        String value=prefs(c).getString(BLOB,null);if(value==null)throw new java.security.GeneralSecurityException("No saved key");
        byte[] blob=Base64.decode(value,Base64.NO_WRAP);
        try{
            if(blob.length!=60)throw new java.security.GeneralSecurityException("Invalid wrapped key");
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.DECRYPT_MODE,wrappingKey(false),new GCMParameterSpec(128,blob,0,12));cipher.updateAAD(AAD);
            byte[] root=cipher.doFinal(blob,12,blob.length-12);
            if(root.length!=32){Arrays.fill(root,(byte)0);throw new java.security.GeneralSecurityException("Invalid saved key");}
            return root;
        }finally{Arrays.fill(blob,(byte)0);}
    }
    static boolean forget(Context c){
        try{KeyStore ks=store();if(ks.containsAlias(ALIAS))ks.deleteEntry(ALIAS);}
        catch(Exception e){return false;}
        return prefs(c).edit().remove(BLOB).commit();
    }
}
