package com.pentastone;

import com.pentastone.engine.WebServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.*;

public class WebServerTest {

    private WebServer server;

    @AfterEach
    public void tearDown() {
        if (server != null) {
            server.stop();
        }
    }

    @Test
    @DisplayName("WebServer serves /api/config JSON and image assets over HTTP")
    public void testConfigAndAssetEndpoints() throws IOException, InterruptedException {
        server = new WebServer(0);
        server.start();
        int port = server.getPort();
        assertTrue(port > 0);

        HttpClient client = HttpClient.newHttpClient();

        HttpResponse<String> configResp = client.send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/config")).GET().build(),
                HttpResponse.BodyHandlers.ofString()
        );
        assertEquals(200, configResp.statusCode());
        assertTrue(configResp.body().contains("Oblivion Sovereign"));
        assertTrue(configResp.body().contains("EXTREME"));
        assertTrue(configResp.body().contains("Balas dendam"));
        assertTrue(configResp.body().contains("\"buffTag\":\"ATK +20%\""));
        assertTrue(configResp.body().contains("\"buffEffects\":"));
        assertTrue(configResp.body().contains("+20 Max HP"));

        HttpResponse<byte[]> imgResp = client.send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/images/bg_title.jpeg")).GET().build(),
                HttpResponse.BodyHandlers.ofByteArray()
        );
        assertEquals(200, imgResp.statusCode());
        assertTrue(imgResp.body().length > 0);

        HttpResponse<String> notFoundResp = client.send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/missing_file.xyz")).GET().build(),
                HttpResponse.BodyHandlers.ofString()
        );
        assertEquals(404, notFoundResp.statusCode());
    }

    @Test
    @DisplayName("WebServer serves the animated planet map model as binary glTF")
    public void testServesPlanetMapModel() throws IOException, InterruptedException {
        server = new WebServer(0);
        server.start();

        HttpResponse<byte[]> modelResp = HttpClient.newHttpClient().send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + server.getPort() + "/models/pentastone_cosmic_orbits.glb"))
                        .GET().build(),
                HttpResponse.BodyHandlers.ofByteArray()
        );

        assertEquals(200, modelResp.statusCode());
        assertEquals("model/gltf-binary", modelResp.headers().firstValue("Content-Type").orElse(""));
        assertTrue(modelResp.body().length > 12);
        assertEquals('g', modelResp.body()[0]);
        assertEquals('l', modelResp.body()[1]);
        assertEquals('T', modelResp.body()[2]);
        assertEquals('F', modelResp.body()[3]);
    }

    @Test
    @DisplayName("WebServer serves the supplied map with local assets and game integration")
    public void testServesInteractivePlanetMap() throws IOException, InterruptedException {
        server = new WebServer(0);
        server.start();

        HttpClient client = HttpClient.newHttpClient();
        HttpResponse<String> mapResp = client.send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + server.getPort() + "/planet-map.html"))
                        .GET().build(),
                HttpResponse.BodyHandlers.ofString()
        );
        HttpResponse<byte[]> runtimeResp = client.send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + server.getPort() + "/js/planet_map_vendor.bundle.js"))
                        .GET().build(),
                HttpResponse.BodyHandlers.ofByteArray()
        );

        assertEquals(200, mapResp.statusCode());
        assertTrue(mapResp.body().contains("<title>Pentastone: Pilih Map</title>"));
        assertTrue(mapResp.body().contains("/js/planet_map_vendor.bundle.js"));
        assertTrue(mapResp.body().contains("window.setClearedPlanets"));
        assertTrue(mapResp.body().contains("type:'planet-selected'"));
        assertFalse(mapResp.body().contains("cdn.jsdelivr.net"));
        assertEquals(200, runtimeResp.statusCode());
        assertEquals("application/javascript; charset=UTF-8", runtimeResp.headers().firstValue("Content-Type").orElse(""));
        assertTrue(runtimeResp.body().length > 100_000);
    }

    @Test
    @DisplayName("WebServer serves all stage background videos as MP4")
    public void testServesStageBackgroundVideos() throws IOException, InterruptedException {
        server = new WebServer(0);
        server.start();
        HttpClient client = HttpClient.newHttpClient();

        for (int stage = 1; stage <= 5; stage++) {
            HttpResponse<byte[]> videoResp = client.send(
                    HttpRequest.newBuilder(URI.create(
                            "http://localhost:" + server.getPort() + "/videos/stage_" + stage + "_hidup.mp4"))
                            .GET().build(),
                    HttpResponse.BodyHandlers.ofByteArray()
            );

            assertEquals(200, videoResp.statusCode());
            assertEquals("video/mp4", videoResp.headers().firstValue("Content-Type").orElse(""));
            assertTrue(videoResp.body().length > 1_000);
            assertEquals((byte) 'f', videoResp.body()[4]);
            assertEquals((byte) 't', videoResp.body()[5]);
            assertEquals((byte) 'y', videoResp.body()[6]);
            assertEquals((byte) 'p', videoResp.body()[7]);
        }
    }

    @Test
    @DisplayName("WebServer serves audio.js and voice.js ES6 modules over HTTP")
    public void testServesAudioAndVoiceModules() throws IOException, InterruptedException {
        server = new WebServer(0);
        server.start();
        HttpClient client = HttpClient.newHttpClient();

        for (String path : new String[]{"/js/audio.js", "/js/voice.js"}) {
            HttpResponse<String> resp = client.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + server.getPort() + path))
                            .GET().build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertEquals(200, resp.statusCode(), "Expected HTTP 200 for " + path);
            assertEquals("application/javascript; charset=UTF-8", resp.headers().firstValue("Content-Type").orElse(""));
            assertTrue(resp.body().length() > 1_000, "Expected non-empty JS module for " + path);
        }
    }

    @Test
    @DisplayName("WebServer serves Void Assassin mastered MP3 voice clips with audio/mpeg MIME type")
    public void testServesVoidAssassinVoiceAssets() throws IOException, InterruptedException {
        server = new WebServer(0);
        server.start();
        HttpClient client = HttpClient.newHttpClient();

        String[] clips = {
                "/audio/aether_warrior/ultimate_line.mp3",
                "/audio/aether_warrior/select.mp3",
                "/audio/aether_warrior/cutscene_1.mp3",
                "/audio/aether_warrior/cutscene_2.mp3",
                "/audio/aether_warrior/cutscene_3.mp3",
                "/audio/aether_warrior/victory.mp3",
                "/audio/aether_warrior/ko.mp3",
                "/audio/void_assassin/cutscene_1.mp3",
                "/audio/void_assassin/cutscene_2.mp3",
                "/audio/void_assassin/cutscene_3.mp3",
                "/audio/void_assassin/ko.mp3",
                "/audio/game/masuk_planet.mp3",
                "/audio/game/sound_ingame.mp3",
                "/audio/game/sound_galaxy.mp3"
        };
        for (String path : clips) {
            HttpResponse<byte[]> resp = client.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + server.getPort() + path))
                            .GET().build(),
                    HttpResponse.BodyHandlers.ofByteArray()
            );
            assertEquals(200, resp.statusCode(), "Expected HTTP 200 for " + path);
            assertEquals("audio/mpeg", resp.headers().firstValue("Content-Type").orElse(""));
            assertTrue(resp.body().length > 10_000, "Expected non-empty MP3 audio for " + path);
        }
        String[] wavClips = {
                "/audio/void_assassin/ulti_assasinv2.wav",
                "/audio/void_assassin/hero_assasin.wav",
                "/audio/void_assassin/victory.wav"
        };
        for (String path : wavClips) {
            HttpResponse<byte[]> resp = client.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + server.getPort() + path))
                            .GET().build(),
                    HttpResponse.BodyHandlers.ofByteArray()
            );
            assertEquals(200, resp.statusCode(), "Expected HTTP 200 for " + path);
            assertEquals("audio/wav", resp.headers().firstValue("Content-Type").orElse(""));
            assertTrue(resp.body().length > 10_000, "Expected non-empty WAV audio for " + path);
        }
    }

    @Test
    @DisplayName("WebServer rejects encoded path traversal with 400 and supports 206 byte ranges")
    public void testPathTraversalAndByteRanges() throws IOException, InterruptedException {
        server = new WebServer(0);
        server.start();
        HttpClient client = HttpClient.newHttpClient();

        for (String badPath : new String[]{"/%2e%2e/pom.xml", "/images/%2e%2e/web/index.html", "/..%5cpom.xml"}) {
            HttpResponse<String> resp = client.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + server.getPort() + badPath))
                            .GET().build(),
                    HttpResponse.BodyHandlers.ofString()
            );
            assertEquals(400, resp.statusCode(), "Expected HTTP 400 for unsafe path: " + badPath);
        }

        HttpResponse<byte[]> rangeResp = client.send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + server.getPort() + "/videos/stage_1_hidup.mp4"))
                        .header("Range", "bytes=0-31")
                        .GET().build(),
                HttpResponse.BodyHandlers.ofByteArray()
        );
        assertEquals(206, rangeResp.statusCode());
        assertEquals(32, rangeResp.body().length);
        assertTrue(rangeResp.headers().firstValue("Content-Range").orElse("").startsWith("bytes 0-31/"));

        HttpResponse<String> methodNotAllowedResp = client.send(
                HttpRequest.newBuilder(URI.create("http://localhost:" + server.getPort() + "/api/config"))
                        .POST(HttpRequest.BodyPublishers.noBody()).build(),
                HttpResponse.BodyHandlers.ofString()
        );
        assertEquals(405, methodNotAllowedResp.statusCode());
    }
}
