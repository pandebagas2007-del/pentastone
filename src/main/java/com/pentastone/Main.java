package com.pentastone;

import com.pentastone.engine.GameEngine;
import com.pentastone.engine.WebServer;

import java.awt.Desktop;
import java.io.IOException;
import java.net.URI;

/**
 * Entry point aplikasi Pentastone: The Five Cosmic Stones.
 * Default menjalankan Web Fighting Edition pada http://localhost:8080.
 * Gunakan argumen {@code --console} untuk mode RPG konsol klasik.
 */
public class Main {
    public static void main(String[] args) {
        boolean consoleMode = false;
        int port = 8080;

        for (String arg : args) {
            if ("--console".equalsIgnoreCase(arg)) {
                consoleMode = true;
            } else if (arg.startsWith("--port=")) {
                try {
                    int parsed = Integer.parseInt(arg.substring("--port=".length()));
                    if (parsed >= 0 && parsed <= 65535) {
                        port = parsed;
                    }
                } catch (NumberFormatException ignored) {
                    // gunakan port default 8080
                }
            }
        }

        if (consoleMode) {
            GameEngine engine = new GameEngine();
            engine.start();
            return;
        }

        WebServer server = new WebServer(port);
        try {
            server.start();
            String url = "http://localhost:" + server.getPort();
            System.out.println("=============================================================");
            System.out.println("  PENTASTONE: THE FIVE COSMIC STONES (2D FIGHTING EDITION)");
            System.out.println("  Buka di browser Desktop atau Mobile: " + url);
            System.out.println("  (Gunakan argumen --console untuk mode RPG konsol klasik)");
            System.out.println("=============================================================");

            if (Desktop.isDesktopSupported() && Desktop.getDesktop().isSupported(Desktop.Action.BROWSE)) {
                try {
                    Desktop.getDesktop().browse(URI.create(url));
                } catch (Exception ignored) {
                    // abaikan jika lingkungan tidak mendukung auto-open browser
                }
            }

            Thread.currentThread().join();
        } catch (IOException e) {
            System.err.println("Gagal menjalankan WebServer di port " + port + ": " + e.getMessage());
            System.err.println("Beralih ke mode konsol klasik...");
            new GameEngine().start();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            server.stop();
        }
    }
}
