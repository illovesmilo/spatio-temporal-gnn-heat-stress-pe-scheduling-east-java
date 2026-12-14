import numpy as np
import thermofeel

SOLAR_CONSTANT = 1367.0
MAX_CLEARNESS = 0.85


def solar_geometry(time_utc, latitude, longitude):
    # Copied from UASGSD_2026_split_windows.ipynb cells 28-29 (NOAA equations).
    day = time_utc.day_of_year.to_numpy()
    hour = (time_utc.hour + time_utc.minute / 60).to_numpy()
    g = 2 * np.pi / 365 * (day - 1 + (hour - 12) / 24)

    equation_of_time = 229.18 * (
        0.000075 + 0.001868 * np.cos(g) - 0.032077 * np.sin(g)
        - 0.006758 * np.cos(2 * g) + 0.000907 * np.sin(2 * g)
    )
    declination = (
        0.006918 - 0.399912 * np.cos(g) + 0.070257 * np.sin(g)
        - 0.006758 * np.cos(2 * g) + 0.000907 * np.sin(2 * g)
        - 0.002697 * np.cos(3 * g) + 0.00148 * np.sin(3 * g)
    )
    distance_factor = (
        1.00011 + 0.034221 * np.cos(g) + 0.00128 * np.sin(g)
        + 0.000719 * np.cos(2 * g) + 0.000077 * np.sin(2 * g)
    )

    hour_angle = np.radians((hour * 60 + equation_of_time + 4 * longitude) / 4 - 180)
    lat = np.radians(latitude)
    cos_zenith = np.sin(lat) * np.sin(declination) + np.cos(lat) * np.cos(declination) * np.cos(hour_angle)
    return np.clip(cos_zenith, 0, 1), distance_factor


def direct_beam_fraction(radiation, cos_zenith, distance_factor):
    top_of_atmosphere = SOLAR_CONSTANT * distance_factor * cos_zenith
    sun_up = top_of_atmosphere > 0

    clearness = np.zeros_like(radiation)
    clearness[sun_up] = np.minimum(radiation[sun_up] / top_of_atmosphere[sun_up], MAX_CLEARNESS)

    fraction = np.zeros_like(radiation)
    positive = clearness > 0
    fraction[positive] = np.exp(3 - 1.34 * clearness[positive] - 1.65 / clearness[positive])

    capped_radiation = np.where(sun_up, np.minimum(radiation, MAX_CLEARNESS * top_of_atmosphere), radiation)
    return np.clip(fraction, 0, 0.9), capped_radiation


def pressure_from_elevation(elevation_m):
    return 1013.25 * (1 - 2.25577e-5 * elevation_m) ** 5.25588


def compute_wbgt_c(times_mid_utc, latitude, longitude, elevation_m, temp_c, rh, wind_ms, shortwave):
    cos_zenith, distance_factor = solar_geometry(times_mid_utc, latitude, longitude)
    direct_fraction, shortwave_used = direct_beam_fraction(shortwave, cos_zenith, distance_factor)

    wbgt_k = thermofeel.calculate_wbgt_liljegren(
        np.asarray(temp_c, float) + 273.15,
        np.asarray(rh, float),
        pressure_from_elevation(np.asarray(elevation_m, float)),
        np.asarray(wind_ms, float),
        shortwave_used,
        direct_fraction,
        cos_zenith,
    )
    return np.asarray(wbgt_k, float) - 273.15
