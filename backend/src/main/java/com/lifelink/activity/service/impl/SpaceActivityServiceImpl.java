package com.lifelink.activity.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.lifelink.common.RecordPage;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lifelink.activity.dto.SpaceActivityResponse;
import com.lifelink.activity.entity.SpaceActivity;
import com.lifelink.activity.mapper.SpaceActivityMapper;
import com.lifelink.activity.service.SpaceActivityService;
import com.lifelink.relationship.entity.Relationship;
import com.lifelink.relationship.mapper.RelationshipMapper;
import com.lifelink.relationship.service.RelationshipPermissionService;
import com.lifelink.user.entity.User;
import com.lifelink.user.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SpaceActivityServiceImpl implements SpaceActivityService {

    private static final String ACTIVE_STATUS = "ACTIVE";

    private final SpaceActivityMapper spaceActivityMapper;
    private final RelationshipMapper relationshipMapper;
    private final RelationshipPermissionService relationshipPermissionService;
    private final org.springframework.jdbc.core.JdbcTemplate jdbc;
    private final UserMapper userMapper;
    private final ObjectMapper objectMapper;

    @Override
    public void createActivity(Long relationshipId, Long actorUserId, String activityType, String targetType, Long targetId, String title, String content, Map<String, Object> metadata) {
        SpaceActivity activity = new SpaceActivity();
        activity.setRelationshipId(relationshipId);
        activity.setActorUserId(actorUserId);
        activity.setActivityType(activityType);
        activity.setTargetType(targetType);
        activity.setTargetId(targetId);
        activity.setTitle(title);
        activity.setContent(content);
        activity.setMetadata(writeMetadata(metadata));
        activity.setStatus(ACTIVE_STATUS);
        activity.setCreatedAt(LocalDateTime.now());
        spaceActivityMapper.insert(activity);
    }

    @Override
    public List<SpaceActivityResponse> listActivities(Long relationshipId, String activityType, Integer page, Integer size, Long userId) {
        requireMember(relationshipId, userId);
        requireActiveRelationship(relationshipId);
        LambdaQueryWrapper<SpaceActivity> wrapper = baseWrapper(activityType)
                .eq(SpaceActivity::getRelationshipId, relationshipId)
                .orderByDesc(SpaceActivity::getCreatedAt).orderByDesc(SpaceActivity::getId);
        return toResponses(selectPage(wrapper, page, size));
    }

    @Override
    public List<SpaceActivityResponse> listMyActivities(String activityType, Integer page, Integer size, Long userId) {
        List<Long> relationshipIds = listCurrentUserRelationshipIds(userId);
        if (relationshipIds.isEmpty()) {
            return new ArrayList<SpaceActivityResponse>();
        }
        LambdaQueryWrapper<SpaceActivity> wrapper = baseWrapper(activityType)
                .in(SpaceActivity::getRelationshipId, relationshipIds)
                .orderByDesc(SpaceActivity::getCreatedAt).orderByDesc(SpaceActivity::getId);
        return toResponses(selectPage(wrapper, page, size));
    }

    private LambdaQueryWrapper<SpaceActivity> baseWrapper(String activityType) {
        LambdaQueryWrapper<SpaceActivity> wrapper = new LambdaQueryWrapper<SpaceActivity>()
                .eq(SpaceActivity::getStatus, ACTIVE_STATUS);
        if (StringUtils.hasText(activityType)) {
            wrapper.eq(SpaceActivity::getActivityType, activityType);
        }
        return wrapper;
    }

    private List<SpaceActivity> selectPage(LambdaQueryWrapper<SpaceActivity> wrapper, Integer page, Integer size) {
        long current = page == null || page < 1 ? 1L : page.longValue();
        long pageSize = size == null || size < 1 ? 20L : Math.min(size.longValue(), 100L);
        return spaceActivityMapper.selectList(wrapper.last(RecordPage.limit(current, pageSize)));
    }

    private void requireActiveRelationship(Long relationshipId) {
        relationshipPermissionService.requireActiveRelationship(relationshipId);
    }

    private void requireMember(Long relationshipId, Long userId) {
        relationshipPermissionService.requireActiveRelationshipMember(relationshipId, userId);
    }

    private List<Long> listCurrentUserRelationshipIds(Long userId) {
        return relationshipPermissionService.listActiveRelationshipIds(userId);
    }

    private List<SpaceActivityResponse> toResponses(List<SpaceActivity> activities) {
        List<SpaceActivityResponse> responses = new ArrayList<SpaceActivityResponse>();
        for (SpaceActivity activity : activities) {
            responses.add(toResponse(activity));
        }
        return responses;
    }

    private SpaceActivityResponse toResponse(SpaceActivity activity) {
        Relationship relationship = relationshipMapper.selectById(activity.getRelationshipId());
        User actor = userMapper.selectById(activity.getActorUserId());
        String table = switch (String.valueOf(activity.getTargetType())) {
            case "SPACE_TODO" -> "space_todos";
            case "DAILY_POST" -> "daily_posts";
            case "ANNIVERSARY" -> "anniversaries";
            default -> null;
        };
        boolean gone = table != null && !Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM " + table + " WHERE id=? AND relationship_id=? AND status <> 'DELETED')",
                Boolean.class, activity.getTargetId(), activity.getRelationshipId()));
        if ("DAILY_POST_COMMENT".equals(activity.getTargetType())) {
            gone = !Boolean.TRUE.equals(jdbc.queryForObject("""
                    SELECT EXISTS (SELECT 1 FROM daily_post_comments c JOIN daily_posts p ON p.id=c.daily_post_id
                    WHERE c.id=? AND c.status='ACTIVE' AND p.status='ACTIVE' AND p.relationship_id=?)
                    """, Boolean.class, activity.getTargetId(), activity.getRelationshipId()));
        }
        return new SpaceActivityResponse(
                activity.getId(),
                activity.getRelationshipId(),
                relationship == null ? null : relationship.getName(),
                activity.getActorUserId(),
                actor == null ? null : actor.getUsername(),
                actor == null ? null : actor.getAvatarUrl(),
                activity.getActivityType(),
                activity.getTargetType(),
                activity.getTargetId(),
                gone ? "" : activity.getTitle(),
                gone ? null : activity.getContent(),
                gone ? Map.of("unavailable", true) : readMetadata(activity.getMetadata()),
                activity.getCreatedAt()
        );
    }

    private String writeMetadata(Map<String, Object> metadata) {
        if (metadata == null || metadata.isEmpty()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(metadata);
        } catch (Exception ex) {
            return null;
        }
    }

    private Map<String, Object> readMetadata(String metadata) {
        if (!StringUtils.hasText(metadata)) {
            return Collections.emptyMap();
        }
        try {
            return objectMapper.readValue(metadata, new TypeReference<Map<String, Object>>() {
            });
        } catch (Exception ex) {
            return Collections.emptyMap();
        }
    }
}
