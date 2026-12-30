package com.pentastone.engine;

import com.pentastone.model.CosmicStoneType;
import com.pentastone.model.Difficulty;
import com.pentastone.model.Enemy;
import com.pentastone.model.Hero;
import com.pentastone.model.HeroClass;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.Executors;

/**
 * HTTP Server ringan berbasis JDK 17 untuk menyajikan game fighting HTML5 Canvas
 * beserta aset gambar dan konfigurasi domain Java melalui {@code /api/config}.
 */
public class WebServer {
    private final int requestedPort;
    private final AssetLoader assetLoader;
    private final RealmService realmService;
    private HttpServer server;
    private final Runnable shutdownAction;

    public WebServer(int port) {
        this(port, () -> System.exit(0));
    }

    public WebServer(int port, Runnable shutdownAction) {
        this.requestedPort = port;
        this.assetLoader = new AssetLoader();
        this.realmService = new RealmService();
        this.shutdownAction = shutdownAction != null ? shutdownAction : () -> System.exit(0);
    }

    public void start() throws IOException {
        if (server != null) {
            return;
        }
        server = HttpServer.create(new InetSocketAddress(requestedPort), 0);
        server.createContext("/api/config", this::handleConfig);
        server.createContext("/api/exit", this::handleExit);
        server.createContext("/", this::handleStatic);
        server.setExecutor(Executors.newCachedThreadPool());
        server.start();
    }

    public void stop() {
        if (server != null) {
            server.stop(0);
            server = null;
        }
    }

    public int getPort() {
        return server != null ? server.getAddress().getPort() : requestedPort;
    }

    private void handleConfig(HttpExchange exchange) throws IOException {
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendResponse(exchange, 405, "text/plain; charset=UTF-8", "Method Not Allowed".getBytes(StandardCharsets.UTF_8));
            return;
        }
        String json = buildConfigJson();
        sendResponse(exchange, 200, "application/json; charset=UTF-8", json.getBytes(StandardCharsets.UTF_8));
    }

    private void handleExit(HttpExchange exchange) throws IOException {
        if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendResponse(exchange, 405, "text/plain; charset=UTF-8", "Method Not Allowed".getBytes(StandardCharsets.UTF_8));
            return;
        }

        sendResponse(exchange, 200, "application/json; charset=UTF-8",
                "{\"ok\":true,\"message\":\"Pentastone is shutting down\"}".getBytes(StandardCharsets.UTF_8));

        Thread shutdownThread = new Thread(() -> {
            try {
                Thread.sleep(200);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            stop();
            shutdownAction.run();
        }, "pentastone-shutdown");
        shutdownThread.setDaemon(false);
        shutdownThread.start();
    }

    private void handleStatic(HttpExchange exchange) throws IOException {
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendResponse(exchange, 405, "text/plain; charset=UTF-8", "Method Not Allowed".getBytes(StandardCharsets.UTF_8));
            return;
        }
        String rawUriPath = exchange.getRequestURI().getRawPath();
        String decodedPath = exchange.getRequestURI().getPath();
        if (isUnsafePath(rawUriPath) || isUnsafePath(decodedPath)) {
            sendResponse(exchange, 400, "text/plain; charset=UTF-8", "Bad Request".getBytes(StandardCharsets.UTF_8));
            return;
        }

        String resourcePath;
        if ("/".equals(decodedPath) || "/index.html".equals(decodedPath)) {
            resourcePath = "/web/index.html";
        } else if (decodedPath.startsWith("/images/")) {
            resourcePath = decodedPath;
        } else {
            resourcePath = "/web" + (decodedPath.startsWith("/") ? decodedPath : "/" + decodedPath);
        }

        Optional<byte[]> bytes = assetLoader.loadResourceBytes(resourcePath);
        if (bytes.isEmpty()) {
            sendResponse(exchange, 404, "text/plain; charset=UTF-8", "Not Found".getBytes(StandardCharsets.UTF_8));
            return;
        }
        sendStaticWithRange(exchange, detectContentType(resourcePath), bytes.get());
    }

    private boolean isUnsafePath(String path) {
        if (path == null) return true;
        String lower = path.toLowerCase();
        return lower.contains("..")
                || lower.contains("\\")
                || lower.contains("\0")
                || lower.contains("%2e")
                || lower.contains("%2f")
                || lower.contains("%5c");
    }

    private void sendStaticWithRange(HttpExchange exchange, String contentType, byte[] body) throws IOException {
        exchange.getResponseHeaders().set("Accept-Ranges", "bytes");
        String rangeHeader = exchange.getRequestHeaders().getFirst("Range");
        if (rangeHeader != null && rangeHeader.startsWith("bytes=") && body.length > 0) {
            String spec = rangeHeader.substring("bytes=".length()).split(",")[0].trim();
            int dash = spec.indexOf('-');
            if (dash >= 0) {
                try {
                    String startStr = spec.substring(0, dash).trim();
                    String endStr = spec.substring(dash + 1).trim();
                    long rawStart = startStr.isEmpty() ? 0L : Long.parseLong(startStr);
                    long rawEnd = endStr.isEmpty() ? (body.length - 1L) : Long.parseLong(endStr);
                    if (startStr.isEmpty() && !endStr.isEmpty()) {
                        long suffixLen = Math.min(body.length, Math.max(0L, Long.parseLong(endStr)));
                        rawStart = body.length - suffixLen;
                        rawEnd = body.length - 1L;
                    }
                    int start = (int) Math.max(0L, Math.min(body.length - 1L, rawStart));
                    int end = (int) Math.max(0L, Math.min(body.length - 1L, rawEnd));
                    if (rawStart < body.length && start <= end) {
                        int len = end - start + 1;
                        exchange.getResponseHeaders().set("Content-Type", contentType);
                        exchange.getResponseHeaders().set("Cache-Control", "no-cache");
                        exchange.getResponseHeaders().set("Content-Range", "bytes " + start + "-" + end + "/" + body.length);
                        exchange.sendResponseHeaders(206, len);
                        try (OutputStream os = exchange.getResponseBody()) {
                            os.write(body, start, len);
                        }
                        return;
                    }
                } catch (NumberFormatException ignored) {
                    // Fall back to full 200 OK response
                }
            }
        }
        sendResponse(exchange, 200, contentType, body);
    }

    private void sendResponse(HttpExchange exchange, int status, String contentType, byte[] body) throws IOException {
        exchange.getResponseHeaders().set("Content-Type", contentType);
        exchange.getResponseHeaders().set("Cache-Control", "no-cache");
        exchange.sendResponseHeaders(status, body.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(body);
        }
    }

    private String detectContentType(String path) {
        String lower = path.toLowerCase();
        if (lower.endsWith(".html")) return "text/html; charset=UTF-8";
        if (lower.endsWith(".css")) return "text/css; charset=UTF-8";
        if (lower.endsWith(".js")) return "application/javascript; charset=UTF-8";
        if (lower.endsWith(".json")) return "application/json; charset=UTF-8";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".glb")) return "model/gltf-binary";
        if (lower.endsWith(".mp4")) return "video/mp4";
        if (lower.endsWith(".mp3")) return "audio/mpeg";
        if (lower.endsWith(".wav")) return "audio/wav";
        if (lower.endsWith(".ogg")) return "audio/ogg";
        return "application/octet-stream";
    }

    private String buildConfigJson() {
        StringBuilder sb = new StringBuilder();
        sb.append("{\n");

        // Heroes
        sb.append("  \"heroes\": [\n");
        HeroClass[] classes = HeroClass.values();
        for (int i = 0; i < classes.length; i++) {
            HeroClass hc = classes[i];
            Hero sample = new Hero(hc.getTitle(), hc);
            String skillName = switch (hc) {
                case WARRIOR -> "Aether Slash";
                case MAGE -> "Chrono Nova";
                case ASSASSIN -> "Void Ambush";
                case PALADIN -> "Solar Judgment";
            };
            int skillCost = switch (hc) {
                case WARRIOR -> 20;
                case MAGE -> 35;
                case ASSASSIN -> 25;
                case PALADIN -> 30;
            };
            String skillMultiplier = switch (hc) {
                case WARRIOR -> "2x ATK";
                case MAGE -> "3x ATK";
                case ASSASSIN -> "2x–4x ATK";
                case PALADIN -> "3x ATK";
            };
            sb.append("    {")
                    .append("\"id\":\"").append(escape(hc.name())).append("\",")
                    .append("\"title\":\"").append(escape(hc.getTitle())).append("\",")
                    .append("\"description\":\"").append(escape(hc.getDescription())).append("\",")
                    .append("\"motivation\":\"").append(escape(hc.getMotivation())).append("\",")
                    .append("\"image\":\"").append(escape(hc.getImageResourcePath())).append("\",")
                    .append("\"maxHp\":").append(sample.getMaxHp()).append(",")
                    .append("\"maxMp\":").append(sample.getMaxMp()).append(",")
                    .append("\"attack\":").append(sample.getBaseAttack()).append(",")
                    .append("\"defense\":").append(sample.getDefense()).append(",")
                    .append("\"speed\":").append(sample.getSpeed()).append(",")
                    .append("\"skillName\":\"").append(escape(skillName)).append("\",")
                    .append("\"skillCost\":").append(skillCost).append(",")
                    .append("\"skillMultiplier\":\"").append(escape(skillMultiplier)).append("\"")
                    .append("}");
            if (i < classes.length - 1) sb.append(",");
            sb.append("\n");
        }
        sb.append("  ],\n");

        // Difficulties
        sb.append("  \"difficulties\": [\n");
        Difficulty[] diffs = Difficulty.values();
        for (int i = 0; i < diffs.length; i++) {
            Difficulty d = diffs[i];
            sb.append("    {")
                    .append("\"id\":\"").append(escape(d.name())).append("\",")
                    .append("\"label\":\"").append(escape(d.getLabel())).append("\",")
                    .append("\"description\":\"").append(escape(d.getDescription())).append("\",")
                    .append("\"enemyHpMultiplier\":").append(d.getEnemyHpMultiplier()).append(",")
                    .append("\"enemyAtkMultiplier\":").append(d.getEnemyAtkMultiplier()).append(",")
                    .append("\"aiAggression\":").append(d.getAiAggression()).append(",")
                    .append("\"dropRateMultiplier\":").append(d.getDropRateMultiplier()).append(",")
                    .append("\"unblockableBossMoves\":").append(d.hasUnblockableBossMoves())
                    .append("}");
            if (i < diffs.length - 1) sb.append(",");
            sb.append("\n");
        }
        sb.append("  ],\n");

        // Stones
        sb.append("  \"stones\": [\n");
        CosmicStoneType[] stones = CosmicStoneType.values();
        for (int i = 0; i < stones.length; i++) {
            CosmicStoneType st = stones[i];
            String buffTag = switch (st) {
                case POWER -> "ATK +20%";
                case SPACE -> "SPD +18% & DASH";
                case REALITY -> "REGEN +1.8 HP/s";
                case TIME -> "CD -22% & MP";
                case MIND -> "STUN -35% & MP";
            };
            String buffSummary = switch (st) {
                case POWER -> "+20% Total ATK di semua serangan & skill";
                case SPACE -> "+18% Kecepatan Gerak & Dash, -28% Cooldown Dash";
                case REALITY -> "Regenerasi +1.8 HP/detik selama bertarung";
                case TIME -> "-22% Durasi & Cooldown Serangan, Regen MP 4.5/detik (Mage)";
                case MIND -> "-35% Durasi Hitstun musuh, +30% Max MP & +25% MP Awal (Mage)";
            };
            String[] buffEffects = switch (st) {
                case POWER -> new String[]{
                        "+20% Total ATK (Light, Heavy, & Skill/Ultimate)",
                        "Bonus Permanen Batu: +20 Max HP, +11 ATK (+5 Base +6 Batu), +3 DEF"
                };
                case SPACE -> new String[]{
                        "+18% Kecepatan Gerak & +18% Kecepatan Dash",
                        "-28% Cooldown Dash (mobilitas & hindaran lebih lincah)",
                        "Bonus Permanen Batu: +20 Max HP, +11 ATK (+5 Base +6 Batu), +3 DEF"
                };
                case REALITY -> new String[]{
                        "Regenerasi +1.8 HP per detik terus-menerus saat bertarung",
                        "Bonus Permanen Batu: +20 Max HP, +11 ATK (+5 Base +6 Batu), +3 DEF"
                };
                case TIME -> new String[]{
                        "-22% Durasi & Cooldown Serangan (kombo jauh lebih cepat)",
                        "Regenerasi MP 4.5/detik (2x lebih cepat untuk Chrono Mage)",
                        "Bonus Permanen Batu: +20 Max HP, +11 ATK (+5 Base +6 Batu), +3 DEF"
                };
                case MIND -> new String[]{
                        "-35% Durasi Hitstun saat terkena serangan musuh",
                        "+30% Max MP & bonus +25% MP awal per stage (khusus Chrono Mage)",
                        "Bonus Permanen Batu: +20 Max HP, +11 ATK (+5 Base +6 Batu), +3 DEF"
                };
            };
            sb.append("    {")
                    .append("\"id\":\"").append(escape(st.name())).append("\",")
                    .append("\"name\":\"").append(escape(st.getDisplayName())).append("\",")
                    .append("\"description\":\"").append(escape(st.getDescription())).append("\",")
                    .append("\"image\":\"").append(escape(st.getImageResourcePath())).append("\",")
                    .append("\"buffTag\":\"").append(escape(buffTag)).append("\",")
                    .append("\"buffSummary\":\"").append(escape(buffSummary)).append("\",")
                    .append("\"statBonus\":\"+20 Max HP • +11 ATK • +3 DEF\",")
                    .append("\"buffEffects\":[");
            for (int e = 0; e < buffEffects.length; e++) {
                sb.append("\"").append(escape(buffEffects[e])).append("\"");
                if (e < buffEffects.length - 1) sb.append(",");
            }
            sb.append("]}");
            if (i < stones.length - 1) sb.append(",");
            sb.append("\n");
        }
        sb.append("  ],\n");

        // Realms
        sb.append("  \"realms\": [\n");
        List<RealmService.Realm> realms = realmService.getRealms();
        for (int i = 0; i < realms.size(); i++) {
            RealmService.Realm r = realms.get(i);
            Enemy boss = r.getGuardianBoss();
            sb.append("    {")
                    .append("\"id\":").append(r.getId()).append(",")
                    .append("\"name\":\"").append(escape(r.getName())).append("\",")
                    .append("\"description\":\"").append(escape(r.getDescription())).append("\",")
                    .append("\"backgroundImage\":\"").append(escape(r.getBackgroundImagePath())).append("\",")
                    .append("\"planetImage\":\"").append(escape(r.getPlanetImagePath())).append("\",")
                    .append("\"requiresAllStones\":").append(r.isRequiresAllStones()).append(",")
                    .append("\"stoneId\":").append(boss.getGuardedStone() != null ? "\"" + escape(boss.getGuardedStone().getType().name()) + "\"" : "null").append(",")
                    .append("\"boss\":{")
                    .append("\"name\":\"").append(escape(boss.getName())).append("\",")
                    .append("\"maxHp\":").append(boss.getMaxHp()).append(",")
                    .append("\"attack\":").append(boss.getBaseAttack()).append(",")
                    .append("\"defense\":").append(boss.getDefense()).append(",")
                    .append("\"speed\":").append(boss.getSpeed()).append(",")
                    .append("\"expReward\":").append(boss.getExpReward()).append(",")
                    .append("\"finalBoss\":").append(boss.isFinalBoss()).append(",")
                    .append("\"maxPhases\":").append(boss.getMaxPhases())
                    .append("},")
                    .append("\"minions\":[");
            List<Enemy> minions = r.getMinions();
            for (int m = 0; m < minions.size(); m++) {
                Enemy min = minions.get(m);
                sb.append("{")
                        .append("\"name\":\"").append(escape(min.getName())).append("\",")
                        .append("\"maxHp\":").append(min.getMaxHp()).append(",")
                        .append("\"attack\":").append(min.getBaseAttack()).append(",")
                        .append("\"defense\":").append(min.getDefense()).append(",")
                        .append("\"speed\":").append(min.getSpeed()).append(",")
                        .append("\"expReward\":").append(min.getExpReward())
                        .append("}");
                if (m < minions.size() - 1) sb.append(",");
            }
            sb.append("]}");
            if (i < realms.size() - 1) sb.append(",");
            sb.append("\n");
        }
        sb.append("  ]\n");

        sb.append("}\n");
        return sb.toString();
    }

    private String escape(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }
}
