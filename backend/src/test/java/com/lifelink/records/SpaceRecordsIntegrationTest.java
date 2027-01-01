package com.lifelink.records;

import com.lifelink.accounting.service.AccountingService;
import com.lifelink.ai.dto.AiChatRequest;
import com.lifelink.ai.service.*;
import com.lifelink.common.BusinessException;
import com.lifelink.daily.service.DailyPostService;
import com.lifelink.dating.dto.CreateDatingRecordRequest;
import com.lifelink.dating.service.DatingRecordService;
import com.lifelink.notification.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

// Opt in against a disposable loopback database initialized from docs/sql.
@EnabledIfEnvironmentVariable(named = "LIFELINK_TEST_PG_PORT", matches = "[0-9]+")
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:postgresql://127.0.0.1:${LIFELINK_TEST_PG_PORT}/postgres?sslmode=disable&prepareThreshold=0",
        "spring.datasource.username=postgres", "spring.datasource.password=postgres",
        "spring.datasource.hikari.maximum-pool-size=1", "lifelink.cycle-care.daily-advice.enabled=false",
        "lifelink.minio.endpoint=http://127.0.0.1:9000"
})
@Transactional
class SpaceRecordsIntegrationTest {
    @Autowired JdbcTemplate db;
    @Autowired SpaceRecords records;
    @Autowired MemoryFacts facts;
    @Autowired RagService rag;
    @Autowired MemoryBuildService builds;
    @Autowired DailyPostService daily;
    @Autowired com.lifelink.daily.mapper.DailyPostMapper posts;
    @Autowired DatingRecordService dates;
    @Autowired NotificationService notifications;
    @Autowired AccountingService finance;
    @MockBean EmbeddingService embedding;
    @MockBean DeepSeekService model;
    @MockBean io.minio.MinioClient minio;
    @MockBean com.lifelink.security.JwtUtil jwt;

    @BeforeEach void seed() {
        db.update("insert into users(id,username,password_hash) values (8001,'test_one','-'),(8002,'test_two','-')");
        db.update("insert into relationships(id,name,type,owner_id) values (81,'A','COUPLE',8001),(82,'B','COUPLE',8002)");
        db.update("insert into relationship_members(relationship_id,user_id) values (81,8001),(82,8002),(82,8001)");
        db.update("""
                insert into daily_posts(id,relationship_id,user_id,content,created_at)
                select i,81,8001,'旅行 '||i,'2026-12-31' from generate_series(101,121) i
                """);
        db.update("insert into daily_posts(id,relationship_id,user_id,content,created_at) values (201,82,8002,'旅行','2026-12-31')");
    }

    @Test void countsAndDates() {
        db.update("""
            insert into space_todos(relationship_id,title,status,created_by,completed_at)
            select 81,'task','DONE',8001,'2026-12-31 23:59:59' from generate_series(1,7)
            """);
        db.update("""
            insert into space_todos(relationship_id,title,status,created_by,completed_at) values
            (81,'next','DONE',8001,'2027-01-01'),(81,'removed','DELETED',8001,'2026-12-31')
            """);
        var today = LocalDate.of(2027, 1, 1);
        var result = facts.answer(81, 8001, "上月完成几件待办？", today);
        int count = db.queryForObject("""
            select count(*) from space_todos where relationship_id=81 and status='DONE'
              and completed_at>='2026-12-01' and completed_at<'2027-01-01'
            """, Integer.class);
        assertThat(count).isEqualTo(7);
        assertThat(result.getAnswer()).contains("2026-12-01", "2026-12-31", "共 " + count + " 条");
        assertThat(result.getReferences()).hasSize(5);
        assertThat(facts.answer(81,8001,"最近 30 天写了几条日常",today).getAnswer()).contains("共 21 条");
        assertThat(facts.answer(81,8001,"2025年2月写了几条日常",today).getReferences()).isEmpty();
        assertThat(facts.answer(81,8001,"第一次旅行",today).getReferences()).hasSize(1);
        db.update("insert into anniversaries(relationship_id,title,created_by,anniversary_date,repeat_type) values(81,'leap',8001,'2024-02-29','YEARLY')");
        assertThat(records.review(81,8001, YearMonth.of(2024,2)).entries()).singleElement()
                .extracting(SpaceRecords.Entry::date).isEqualTo(LocalDate.of(2024,2,29));
        assertThat(records.review(81,8001, YearMonth.of(2025,2)).entries()).singleElement()
                .extracting(SpaceRecords.Entry::date).isEqualTo(LocalDate.of(2025,2,28));
        assertThatThrownBy(() -> records.review(81,8002, YearMonth.of(2026,12))).isInstanceOf(BusinessException.class);
        verifyNoInteractions(model, embedding);
    }

    @Test void pageBoundaries() {
        assertThat(daily.listPosts(81L,1,20,8001L)).hasSize(20);
        assertThat(daily.listPosts(81L,2,20,8001L)).singleElement().extracting("id").isEqualTo(101L);
        db.update("insert into account_books(id,owner_id,relationship_id,name,type) values(31,8001,81,'A','RELATIONSHIP')");
        db.update("""
            insert into transactions(id,account_book_id,user_id,type,amount,title,transaction_time)
            select i,31,8001,'EXPENSE',10,'test','2026-12-31' from generate_series(1,51) i
            """);
        var last = finance.listTransactions(31L,81L,"EXPENSE","2026-12-01","2026-12-31",2,50,8001L,"space");
        assertThat(last.total()).isEqualTo(51);
        assertThat(last.records()).singleElement().extracting("id").isEqualTo(1L);
        assertThat(finance.getSpaceTransaction(1L,81L,8001L).getId()).isEqualTo(1L);
        assertThatThrownBy(() -> finance.getSpaceTransaction(1L,82L,8001L)).isInstanceOf(BusinessException.class);
        db.update("""
            insert into notifications(id,receiver_user_id,notification_type,title,relationship_id)
            select i,8001,'DAILY_POST_LIKED','like',81+i%2 from generate_series(1,101) i
            """);
        assertThat(Stream.of(1,2,3).flatMap(page -> notifications.listMyNotifications("UNREAD",null,page,50,8001L).stream())
                .map(n -> n.getId()).distinct()).hasSize(101);
        notifications.markAsRead(101L,8001L);
        assertThat(notifications.listMyNotifications("UNREAD",null,1,50,8001L)).last().extracting("id").isEqualTo(51L);
    }

    @Test void planAndAlbum() {
        db.update("insert into file_resources(id,user_id,bucket,object_key) values(9,8001,'demo','test.jpg')");
        db.update("insert into daily_post_images(daily_post_id,file_id,sort_order) values(101,9,1),(101,9,0),(201,9,0)");
        var first = records.photos(81,8001,null,8001L,null,1).get(0);
        assertThat(first.sortOrder()).isZero();
        assertThat(records.photos(81,8001,null,null,first.id(),36)).singleElement().extracting("sortOrder").isEqualTo(1);
        db.update("insert into calendar_events(id,relationship_id,title,event_type,start_time,created_by) values(50,81,'show','APPOINTMENT','2020-01-01',8001)");
        var req = new CreateDatingRecordRequest();
        req.setRelationshipId(81L);
        req.setDatingDate(LocalDate.of(2026,12,31));
        req.setActivities(List.of("show"));
        req.setCalendarEventId(50L);
        req.setDailyPostId(101L);
        var date = dates.createDatingRecord(req,8001L);
        assertThat(dates.createDatingRecord(req,8001L).getId()).isEqualTo(date.getId());
        assertThat(records.review(81,8001,YearMonth.of(2026,12)).entries()).hasSize(22);
        daily.deletePost(101L,8001L);
        assertThat(dates.getDatingRecord(date.getId(),8001L).getDailyPostId()).isNull();
        assertThat(records.photos(81,8001,null,null,null,36)).isEmpty();
        req.setCalendarEventId(null);
        req.setDailyPostId(201L);
        assertThatThrownBy(() -> dates.createDatingRecord(req,8001L)).isInstanceOf(BusinessException.class);
    }

    @Test void staleMemoryIsNeverSent() {
        db.update("update daily_posts set status='DELETED' where id<>101");
        when(embedding.embed(anyString())).thenReturn(new float[1024]);
        assertThat(builds.status(81L,8001L).completedAt()).isNull();
        assertThat(builds.build(81L,8001L).getChunkCount()).isOne();
        assertThat(builds.build(81L,8001L).getChunkCount()).isZero();
        assertThat(builds.status(81L,8001L).availableCount()).isOne();
        var post = posts.selectById(101L);
        post.setContent("updated");
        posts.updateById(post);
        var request = new AiChatRequest();
        request.setQuestion("那次看海还发生了什么");
        request.setSpaceId(81L);
        assertThat(rag.chat(request,8001L).getReferences()).isEmpty();
        verifyNoInteractions(model);
        assertThat(builds.build(81L,8001L).getChunkCount()).isOne();
        when(model.generateAnswer(contains("updated"),anyString())).thenReturn("ok");
        assertThat(rag.chat(request,8001L).getAnswer()).isEqualTo("ok");
        daily.deletePost(101L,8001L);
        assertThat(rag.chat(request,8001L).getReferences()).isEmpty();
        assertThatThrownBy(() -> rag.chat(request,8002L)).isInstanceOf(BusinessException.class);
    }
}
