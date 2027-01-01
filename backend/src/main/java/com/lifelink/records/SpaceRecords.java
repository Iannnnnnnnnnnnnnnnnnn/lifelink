package com.lifelink.records;

import com.lifelink.common.BusinessException;
import com.lifelink.file.service.FileUrlService;
import com.lifelink.relationship.service.RelationshipPermissionService;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SpaceRecords {
    private final JdbcTemplate jdbc;
    private final RelationshipPermissionService permissions;
    private final FileUrlService urls;

    public record Entry(String type, long id, LocalDate date, String title) {}
    public record Photo(long id, long postId, long userId, String author, LocalDateTime createdAt,
                        int sortOrder, String thumbnailUrl, String url, String caption) {}
    public record Review(List<Entry> entries, List<Photo> photos, String nearestMonth) {}

    // The same dates and visibility rules are used by monthly reviews and exact answers.
    public List<Entry> entries(long space, long user, LocalDate start, LocalDate end) {
        permissions.requireActiveRelationshipMember(space, user);
        List<Entry> entries = new ArrayList<>(jdbc.query("""
                SELECT 'MOMENT', id, created_at, left(content, 180) FROM daily_posts
                  WHERE relationship_id=? AND status='ACTIVE' AND created_at>=? AND created_at<?
                UNION ALL
                SELECT 'TODO', id, completed_at, title FROM space_todos
                  WHERE relationship_id=? AND status='DONE' AND completed_at>=? AND completed_at<?
                UNION ALL
                SELECT 'DATE', id, dating_date, concat_ws(' · ', activities->>0, location) FROM dating_records
                  WHERE relationship_id=? AND status='ACTIVE' AND dating_date>=? AND dating_date<?
                """, (rs, n) -> new Entry(rs.getString(1), rs.getLong(2), rs.getTimestamp(3).toLocalDateTime().toLocalDate(),
                rs.getString(4)), space, start, end, space, start, end, space, start, end));
        jdbc.query("""
                SELECT id, anniversary_date, title, repeat_type FROM anniversaries
                WHERE relationship_id=? AND status='ACTIVE' AND anniversary_date<?
                """, rs -> {
            LocalDate original = rs.getObject(2, LocalDate.class);
            boolean yearly = "YEARLY".equals(rs.getString(4));
            int firstYear = yearly ? Math.max(original.getYear(), start.getYear()) : original.getYear();
            for (int year = firstYear; year <= (yearly ? end.getYear() : firstYear); year++) {
                LocalDate date = original.withYear(year);
                if (!date.isBefore(start) && date.isBefore(end)) {
                    entries.add(new Entry("EVENT", rs.getLong(1), date, rs.getString(3)));
                }
            }
        }, space, end);
        entries.sort(Comparator.comparing(Entry::date).thenComparingLong(Entry::id));
        return entries;
    }

    public Review review(long space, long user, YearMonth month) {
        List<Entry> entries = entries(space, user, month.atDay(1), month.plusMonths(1).atDay(1));
        if (!entries.isEmpty()) return new Review(entries, photos(space, user, month, null, null, 24), null);
        String nearest = jdbc.query("""
            SELECT to_char(d,'YYYY-MM') FROM (
              SELECT created_at AS d FROM daily_posts WHERE relationship_id=? AND status='ACTIVE'
              UNION ALL SELECT completed_at FROM space_todos WHERE relationship_id=? AND status='DONE'
              UNION ALL SELECT dating_date FROM dating_records WHERE relationship_id=? AND status='ACTIVE'
              UNION ALL SELECT anniversary_date FROM anniversaries WHERE relationship_id=? AND status='ACTIVE'
            ) s WHERE d IS NOT NULL ORDER BY abs(d::date - CAST(? AS date)), d DESC LIMIT 1
            """, rs -> rs.next() ? rs.getString(1) : null, space, space, space, space, month.atDay(15));
        return new Review(entries, List.of(), nearest);
    }

    public List<Photo> photos(long space, long user, YearMonth month, Long author, Long before, int limit) {
        permissions.requireActiveRelationshipMember(space, user);
        String sql = """
                SELECT i.id, p.id, p.user_id, u.username, p.created_at, i.sort_order, f.bucket, f.object_key, left(p.content,120)
                FROM daily_posts p JOIN daily_post_images i ON i.daily_post_id=p.id
                JOIN file_resources f ON i.file_id=f.id JOIN users u ON p.user_id=u.id
                WHERE p.relationship_id=? AND p.status='ACTIVE'
                """;
        List<Object> args = new ArrayList<>();
        args.add(space);
        if (month != null) {
            sql += " AND p.created_at>=? AND p.created_at<?";
            args.add(month.atDay(1));
            args.add(month.plusMonths(1).atDay(1));
        }
        if (author != null) {
            sql += " AND p.user_id=?";
            args.add(author);
        }
        if (before != null) {
            sql += """
                     AND (p.created_at, p.id, -i.sort_order, i.id) < (
                       SELECT d.created_at, d.id, -j.sort_order, j.id FROM daily_post_images j
                       JOIN daily_posts d ON j.daily_post_id=d.id WHERE j.id=? AND d.relationship_id=?)
                    """;
            args.add(before);
            args.add(space);
        }
        sql += " ORDER BY p.created_at DESC, p.id DESC, i.sort_order ASC, i.id DESC LIMIT ?";
        args.add(Math.min(48, Math.max(1, limit)));
        return jdbc.query(sql, (rs, n) -> new Photo(rs.getLong(1), rs.getLong(2), rs.getLong(3), rs.getString(4),
                rs.getObject(5, LocalDateTime.class), rs.getInt(6),
                "/api/relationships/" + space + "/photos/" + rs.getLong(1) + "/thumbnail",
                urls.buildPublicUrl(rs.getString(7), rs.getString(8)), rs.getString(9)), args.toArray());
    }

    public record ObjectKey(String bucket, String key) {}

    public ObjectKey image(long space, long user, long id) {
        permissions.requireActiveRelationshipMember(space, user);
        return jdbc.query("""
            SELECT f.bucket, f.object_key FROM daily_posts p JOIN daily_post_images i ON i.daily_post_id=p.id
            JOIN file_resources f ON i.file_id=f.id WHERE p.status='ACTIVE' AND p.relationship_id=? AND i.id=?
            """, (rs, n) -> new ObjectKey(rs.getString(1), rs.getString(2)), space, id)
                .stream().findFirst().orElseThrow(() -> new BusinessException(404, "Photo not found"));
    }

    public Entry nextPlan(long space, long user) {
        permissions.requireActiveRelationshipMember(space, user);
        return jdbc.query("""
            SELECT id,start_time,title FROM calendar_events WHERE relationship_id=? AND status='ACTIVE'
              AND start_time>=? ORDER BY start_time,id LIMIT 1
            """, rs -> rs.next() ? new Entry("PLAN", rs.getLong(1), rs.getTimestamp(2).toLocalDateTime().toLocalDate(),
                rs.getString(3)) : null, space, LocalDateTime.now());
    }
}
