package com.corporate.inquiry;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

import com.corporate.inquiry.visitors.VisitorCounter;
import java.lang.reflect.Constructor;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.ResultSetExtractor;

class VisitorCounterTest {
    private final AtomicReference<Instant> now = new AtomicReference<>(Instant.parse("2026-11-29T06:00:00Z"));
    private final Clock clock = new Clock() {
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now.get(); }
    };

    @SuppressWarnings("unchecked")
    private VisitorCounter counter(JdbcTemplate jdbc) throws Exception {
        when(jdbc.query(anyString(), any(ResultSetExtractor.class), any(Object[].class))).thenReturn(0L);
        Constructor<VisitorCounter> c = VisitorCounter.class.getDeclaredConstructor(JdbcTemplate.class, Clock.class, ZoneId.class);
        c.setAccessible(true);
        return c.newInstance(jdbc, clock, ZoneId.of("Asia/Kolkata"));
    }

    @Test
    void countsDistinctVisitorsOncePerDayAndExpiresLiveOnes() throws Exception {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        VisitorCounter counter = counter(jdbc);

        assertThat(counter.ping("10.0.0.1", "Firefox", true)).isEqualTo(new VisitorCounter.Counts(1, 1));
        assertThat(counter.ping("10.0.0.1", "Firefox", true)).isEqualTo(new VisitorCounter.Counts(1, 1)); // same visitor
        assertThat(counter.ping("10.0.0.2", "Chrome", true)).isEqualTo(new VisitorCounter.Counts(2, 2));
        verify(jdbc, times(2)).update(contains("visitor_daily"), any(Object.class));

        now.set(now.get().plusSeconds(180)); // past the live window
        assertThat(counter.ping("10.0.0.3", "Safari", false)).isEqualTo(new VisitorCounter.Counts(0, 2)); // not counted (opt-out/bot)
    }

    @Test
    void newDayResetsCountsAndSalt() throws Exception {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        VisitorCounter counter = counter(jdbc);
        counter.ping("10.0.0.1", "Firefox", true);
        now.set(Instant.parse("2026-11-29T19:00:00Z")); // past midnight in Asia/Kolkata
        assertThat(counter.ping("10.0.0.1", "Firefox", true)).isEqualTo(new VisitorCounter.Counts(1, 1));
    }
}
