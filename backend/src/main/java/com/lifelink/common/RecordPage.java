package com.lifelink.common;

/** PostgreSQL pagination for record lists. No global MyBatis pagination plugin is installed. */
public final class RecordPage {
    private RecordPage() {}

    public static String limit(long page, long size) {
        return "LIMIT " + size + " OFFSET " + ((page - 1) * size);
    }
}
