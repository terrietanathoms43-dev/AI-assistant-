package com.contextbridge.companion;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Only the verified update file is exposed, through a temporary URI grant. */
public final class UpdateApkProvider extends ContentProvider {
 static final String FILE="bubbli-update.apk";
 static Uri uri(android.content.Context context){return Uri.parse("content://"+context.getPackageName()+".update/"+FILE);}
 private boolean matches(Uri value){return getContext()!=null&&uri(getContext()).equals(value);}
 @Override public boolean onCreate(){return true;}
 private File verified(Uri uri) throws FileNotFoundException {
  if(!matches(uri))throw new FileNotFoundException("Unknown update file");
  File file=new File(getContext().getCacheDir(),FILE);
  if(!file.isFile())throw new FileNotFoundException("No verified APK");
  return file;
 }
 @Override public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException {
  if(!"r".equals(mode))throw new FileNotFoundException("Read only");
  return ParcelFileDescriptor.open(verified(uri),ParcelFileDescriptor.MODE_READ_ONLY);
 }
 @Override public String getType(Uri uri){return matches(uri)?"application/vnd.android.package-archive":null;}
 @Override public Cursor query(Uri uri,String[] projection,String selection,String[] args,String sort){
  try{
   File file=verified(uri);
   String[] columns=projection==null?new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE}:projection;
   MatrixCursor result=new MatrixCursor(columns);
   Object[] row=new Object[columns.length];
   for(int i=0;i<columns.length;i++){if(OpenableColumns.DISPLAY_NAME.equals(columns[i]))row[i]=FILE;else if(OpenableColumns.SIZE.equals(columns[i]))row[i]=file.length();}
   result.addRow(row);return result;
  }catch(FileNotFoundException missing){return null;}
 }
 @Override public Uri insert(Uri uri,ContentValues values){throw new UnsupportedOperationException();}
 @Override public int update(Uri uri,ContentValues values,String selection,String[] args){throw new UnsupportedOperationException();}
 @Override public int delete(Uri uri,String selection,String[] args){throw new UnsupportedOperationException();}
}
