package com.pentastone.engine;

import java.io.IOException;
import java.io.InputStream;
import java.util.Optional;

/**
 * Utilitas pemuatan aset sumber daya dari classpath secara aman (null-safe).
 * Aset gambar pada {@code src/main/resources/images/} disiapkan untuk integrasi GUI mendatang.
 */
public class AssetLoader {
    public static final String TITLE_BACKGROUND_PATH = "/images/bg_title.jpeg";
    public static final String SOLAR_MAP_BACKGROUND_PATH = "/images/bg_solar_map.jpeg";

    /**
     * Memeriksa apakah file resource tersedia pada classpath aplikasi.
     *
     * @param resourcePath path resource relatif terhadap classpath (contoh: {@code /images/bg_title.jpeg})
     * @return {@code true} jika resource ditemukan dan dapat dibuka
     */
    public boolean resourceExists(String resourcePath) {
        String normalized = normalizePath(resourcePath);
        if (normalized == null) {
            return false;
        }
        try (InputStream stream = getClass().getResourceAsStream(normalized)) {
            return stream != null;
        } catch (IOException e) {
            return false;
        }
    }

    /**
     * Membaca seluruh byte dari resource pada classpath secara aman.
     *
     * @param resourcePath path resource pada classpath
     * @return {@link Optional} berisi byte resource, atau {@link Optional#empty()} jika tidak ditemukan
     */
    public Optional<byte[]> loadResourceBytes(String resourcePath) {
        String normalized = normalizePath(resourcePath);
        if (normalized == null) {
            return Optional.empty();
        }
        try (InputStream stream = getClass().getResourceAsStream(normalized)) {
            if (stream == null) {
                return Optional.empty();
            }
            return Optional.of(stream.readAllBytes());
        } catch (IOException e) {
            return Optional.empty();
        }
    }

    private String normalizePath(String resourcePath) {
        if (resourcePath == null || resourcePath.isBlank()) {
            return null;
        }
        String trimmed = resourcePath.trim();
        return trimmed.startsWith("/") ? trimmed : "/" + trimmed;
    }
}
