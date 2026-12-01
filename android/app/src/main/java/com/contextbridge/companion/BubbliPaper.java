package com.contextbridge.companion;
import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.drawable.Drawable;
/** Noninteractive wallpaper, independent of conversation data. */
final class BubbliPaper extends Drawable {
 private final float scale;
 private final int background,ink;
 private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
 BubbliPaper(float scale,int background,int ink){this.scale=scale;this.background=background;this.ink=ink;}
 @Override public void draw(Canvas c){
  Rect b=getBounds();c.save();c.clipRect(b);c.drawColor(background);c.translate(b.left,b.top);c.scale(scale,scale);
  paint.setColor(ink);paint.setStyle(Paint.Style.STROKE);paint.setStrokeWidth(1.4f);paint.setStrokeCap(Paint.Cap.ROUND);paint.setStrokeJoin(Paint.Join.ROUND);
  for(float y=24;y<b.height()/scale;y+=168){for(float x=12;x<b.width()/scale;x+=180){
   c.drawRoundRect(new RectF(x,y,x+30,y+21),8,8,paint);
   Path tail=new Path();tail.moveTo(x+6,y+21);tail.lineTo(x+4,y+27);tail.lineTo(x+14,y+21);c.drawPath(tail,paint);
   for(int i=0;i<3;i++)c.drawCircle(x+8+i*7,y+11,0.8f,paint);
   float sx=x+104,sy=y+59;c.drawLine(sx-5,sy,sx+5,sy,paint);c.drawLine(sx,sy-5,sx,sy+5,paint);
   Path heart=new Path();heart.moveTo(x+45,y+106);heart.cubicTo(x+31,y+94,x+39,y+88,x+45,y+96);heart.cubicTo(x+51,y+88,x+59,y+94,x+45,y+106);c.drawPath(heart,paint);
  }}
  c.restore();
 }
 @Override public void setAlpha(int alpha){}
 @Override public void setColorFilter(ColorFilter filter){}
 @Override public int getOpacity(){return PixelFormat.OPAQUE;}
}
