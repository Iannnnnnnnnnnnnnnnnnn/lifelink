package com.lifelink.records;

import com.lifelink.common.BusinessException;
import com.lifelink.common.Result;
import com.lifelink.security.LoginUser;
import io.minio.GetObjectArgs;
import io.minio.MinioClient;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import javax.imageio.ImageIO;
import java.io.ByteArrayOutputStream;
import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/relationships/{space}")
@RequiredArgsConstructor
public class SpaceRecordController {
    private final SpaceRecords records;
    private final MinioClient minio;

    @GetMapping("/month-review")
    public Result<SpaceRecords.Review> review(@PathVariable long space, @RequestParam String month,
                                              @AuthenticationPrincipal LoginUser user) {
        return Result.success(records.review(space, user.getId(), parseMonth(month)));
    }

    @GetMapping("/next-plan")
    public Result<SpaceRecords.Entry> nextPlan(@PathVariable long space, @AuthenticationPrincipal LoginUser user) {
        return Result.success(records.nextPlan(space, user.getId()));
    }

    @GetMapping("/photos")
    public Result<List<SpaceRecords.Photo>> photos(@PathVariable long space,
            @RequestParam(required = false) String month, @RequestParam(required = false) Long author,
            @RequestParam(required = false) Long before, @RequestParam(defaultValue = "36") int size,
            @AuthenticationPrincipal LoginUser user) {
        return Result.success(records.photos(space, user.getId(), month == null ? null : parseMonth(month), author, before, size));
    }

    @GetMapping("/photos/{id}/thumbnail")
    public ResponseEntity<byte[]> thumbnail(@PathVariable long space, @PathVariable long id,
                                             @AuthenticationPrincipal LoginUser user) {
        var object = records.image(space, user.getId(), id);
        try (var stream = minio.getObject(GetObjectArgs.builder().bucket(object.bucket()).object(object.key()).build());
             var input = ImageIO.createImageInputStream(stream);
             var bytes = new ByteArrayOutputStream()) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) return ResponseEntity.status(415).build();
            var reader = readers.next();
            try {
                reader.setInput(input, true, true);
                int step = Math.max(1, (Math.max(reader.getWidth(0), reader.getHeight(0)) + 479) / 480);
                var params = reader.getDefaultReadParam();
                params.setSourceSubsampling(step, step, 0, 0);
                ImageIO.write(reader.read(0, params), "png", bytes);
                return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaType.IMAGE_PNG).body(bytes.toByteArray());
            } finally {
                reader.dispose();
            }
        } catch (Exception ex) {
            throw new BusinessException(404, "Thumbnail unavailable");
        }
    }

    private YearMonth parseMonth(String month) {
        try {
            return YearMonth.parse(month);
        } catch (Exception ex) {
            throw new BusinessException(400, "Invalid month");
        }
    }
}
