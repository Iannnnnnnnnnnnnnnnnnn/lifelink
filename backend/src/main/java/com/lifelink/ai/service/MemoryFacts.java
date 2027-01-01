package com.lifelink.ai.service;

import com.lifelink.ai.dto.AiChatResponse;
import com.lifelink.records.SpaceRecords;
import com.lifelink.records.SpaceRecords.Entry;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class MemoryFacts {
    private final SpaceRecords records;
    private static final Pattern MONTH = Pattern.compile("([1-9][0-9]{3})[年-](0?[1-9]|1[0-2])月?(?![0-9])");
    private static final Pattern DAYS = Pattern.compile("(?:最近|过去|近|last|past) ?([1-9][0-9]{0,2}) ?(?:天|days)");

    record Range(LocalDate start, LocalDate until) {}

    static Range range(String question, LocalDate today) {
        var days = DAYS.matcher(question);
        if (days.find()) return new Range(today.minusDays(Integer.parseInt(days.group(1)) - 1), today.plusDays(1));
        if (question.matches(".*(最近一个月|近一个月|过去一个月|recent month).*")) {
            return new Range(today.minusDays(29), today.plusDays(1));
        }
        YearMonth month = YearMonth.from(today);
        var named = MONTH.matcher(question);
        if (named.find()) month = YearMonth.of(Integer.parseInt(named.group(1)), Integer.parseInt(named.group(2)));
        else if (question.matches(".*(上月|上个月|last month|previous month).*")) month = month.minusMonths(1);
        else if (question.matches(".*(本月|这个月|this month).*")) return new Range(month.atDay(1), today.plusDays(1));
        else return null;
        return new Range(month.atDay(1), month.plusMonths(1).atDay(1));
    }

    public AiChatResponse answer(long space, long user, String question, LocalDate today) {
        String q = question.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
        boolean first = q.contains("第一次") || q.contains("最早") || q.contains("first ");
        Range span = range(q, today);
        if (span == null && !first) return null;
        if (span == null) span = new Range(LocalDate.of(1, 1, 1), today.plusDays(1));
        String type = q.matches(".*(待办|任务|tasks?|to-?dos?).*") ? "TODO"
                : q.matches(".*(日常|帖子|posts?|moments?).*") ? "MOMENT"
                : q.matches(".*(纪念日|anniversar).*") ? "EVENT" : q.matches(".*(约会|dates?).*") ? "DATE" : "";
        if (q.matches(".*(账单|花费|收入|支出|金额|评论|bills?|comments?).*")) {
            return new AiChatResponse("目前可按时间统计日常、完成的待办、纪念日和约会。", List.of());
        }
        var entries = records.entries(space, user, span.start(), span.until()).stream()
                .filter(item -> type.isEmpty() || type.equals(item.type())).toList();
        if (first) {
            String term = q.replaceAll("我们|我|的|最早|第一次|一起|是什么时候|什么时候|在哪里|哪天|是哪天|去|了|是|[?？。 ]", "");
            if (!type.isEmpty()) term = term.replaceAll("日常|写|发|完成|待办|任务|纪念日|约会|记录", "");
            String keyword = term;
            var match = entries.stream().filter(x -> x.title().toLowerCase(Locale.ROOT).contains(keyword)).findFirst();
            return match.map(x -> new AiChatResponse("最早找到的记录是 " + x.date() + "，" + x.title(), List.of(reference(x))))
                    .orElseGet(() -> new AiChatResponse("没有找到可核实的相关记录。", List.of()));
        }
        var examples = entries.stream().limit(5).map(this::reference).toList();
        String period = span.start() + " 至 " + span.until().minusDays(1) + "（含首尾两天）";
        String basis = switch (type) {
            case "TODO" -> "已完成待办（按完成时间）";
            case "MOMENT" -> "日常（按发布时间）";
            case "EVENT" -> "纪念日（按当期日期）";
            case "DATE" -> "约会（按发生日期）";
            default -> "空间记录（日常按发布、待办按完成、纪念日和约会按发生日期）";
        };
        String answer = period + "，" + basis + "共 " + entries.size() + " 条。";
        if (!examples.isEmpty()) answer += "下方列出 " + examples.size() + " 条可核对的例子。";
        return new AiChatResponse(answer, examples);
    }

    private AiChatResponse.Reference reference(Entry entry) {
        return new AiChatResponse.Reference(entry.type(), entry.id(), entry.title(), null, entry.date());
    }
}
