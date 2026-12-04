package com.contextbridge.backupprobe;

/** Static queries only, validated against the pinned sanitized fixture in CI. */
public final class BackupSchema {
    private BackupSchema(){}
    public static final String CHATS="SELECT c._id,j.raw_string,COUNT(m._id) FROM chat c JOIN jid j ON j._id=c.jid_row_id JOIN message m ON m.chat_row_id=c._id WHERE m.message_type=0 AND m.text_data IS NOT NULL AND length(trim(m.text_data))>0 AND length(m.text_data)<=2000 AND m.key_id IS NOT NULL AND length(m.key_id)>0 AND length(m.key_id)<=256 AND m.timestamp>0 AND m.from_me IN (0,1) AND (j.raw_string LIKE '%@s.whatsapp.net' OR j.raw_string LIKE '%@g.us' OR j.raw_string LIKE '%@lid') GROUP BY c._id,j.raw_string ORDER BY MAX(m.timestamp) DESC,c._id LIMIT 201";
    // Scoped refresh may search farther than the normal picker, but retains a hard scan bound.
    public static final String CHATS_WITH_SUBJECT=CHATS.replace("COUNT(m._id)","COUNT(m._id),substr(c.subject,1,80)");
    public static final String MESSAGES="SELECT m.key_id,m.from_me,m.timestamp,m.text_data,s.raw_string FROM message m LEFT JOIN jid s ON s._id=m.sender_jid_row_id WHERE m.chat_row_id=? AND m.message_type=0 AND m.text_data IS NOT NULL AND length(trim(m.text_data))>0 AND length(m.text_data)<=2000 AND m.key_id IS NOT NULL AND length(m.key_id)>0 AND length(m.key_id)<=256 AND m.timestamp>0 AND m.from_me IN (0,1) ORDER BY m.timestamp DESC,m._id DESC LIMIT 501";
    public static final String MESSAGE_PAGE=MESSAGES.replace("LIMIT 501","LIMIT ? OFFSET ?");
}
