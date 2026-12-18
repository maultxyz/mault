import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location("camera_selection", Path(__file__).resolve().parents[1] / "camera-ctl.py")
HELPER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(HELPER)


class CameraSelectionTests(unittest.TestCase):
    def setUp(self):
        HELPER.CAMERAS.clear()

    def test_unknown_camera_does_not_open_or_fall_back(self):
        with patch.object(HELPER, "find_webcams", return_value=["/dev/video-test-a"]), patch.object(HELPER.Camera, "start") as start:
            with self.assertRaisesRegex(ValueError, "not connected"):
                HELPER.selected_camera("/dev/video-test-b")
            start.assert_not_called()
            self.assertIs(HELPER.selected_camera(None), HELPER.CAMERA)

    def test_distinct_cameras_keep_buffers_and_focus_separate(self):
        with patch.object(HELPER, "find_webcams", return_value=["/dev/video-test-a", "/dev/video-test-b"]), patch.object(HELPER.Camera, "start") as start, patch.object(HELPER.Camera, "healthy", return_value=True):
            first = HELPER.selected_camera("/dev/video-test-a")
            second = HELPER.selected_camera("/dev/video-test-b")
            self.assertIsNot(first, second)
            self.assertIsNot(first.buffer, second.buffer)
            self.assertNotEqual(first.focus_state_path, second.focus_state_path)
            self.assertIs(HELPER.selected_camera("/dev/video-test-a"), first)
            self.assertEqual(start.call_count, 0)

    def test_selecting_default_by_device_does_not_open_it_twice(self):
        with patch.object(HELPER, "find_webcams", return_value=["/dev/video-test-a"]), patch.object(HELPER.CAMERA, "device", "/dev/video-test-a"), patch.object(HELPER.Camera, "start") as start, patch.object(HELPER.CAMERA, "healthy", return_value=True):
            self.assertIs(HELPER.selected_camera("/dev/video-test-a"), HELPER.CAMERA)
            start.assert_not_called()

    def test_initial_open_receives_selected_device_and_reuses_healthy_process(self):
        with patch.object(HELPER, "find_webcams", return_value=["/dev/video-test-a"]), patch.object(HELPER.Camera, "start") as start, patch.object(HELPER.Camera, "healthy", side_effect=[False, True]):
            first = HELPER.selected_camera("/dev/video-test-a")
            self.assertIs(HELPER.selected_camera("/dev/video-test-a"), first)
            start.assert_called_once_with("/dev/video-test-a")


class CameraIdleStopTests(unittest.TestCase):
    def setUp(self):
        HELPER.CAMERAS.clear()

    def idle_camera(self):
        camera = HELPER.Camera()
        camera.device = "/dev/video-test-a"
        camera.proc = object()
        camera.last_used_at = 0
        return camera

    def test_camera_without_requests_or_streams_stops_after_idle_time(self):
        camera = self.idle_camera()
        with patch.object(HELPER, "CAMERA", camera), patch.object(camera, "_stop_proc") as stop:
            HELPER.stop_idle_cameras(HELPER.IDLE_STOP_AFTER_S - 1)
            stop.assert_not_called()
            HELPER.stop_idle_cameras(HELPER.IDLE_STOP_AFTER_S)
            stop.assert_called_once()
            self.assertTrue(camera.idle_stopped)
            self.assertIsNone(camera.buffer.frame)

    def test_open_stream_keeps_camera_running(self):
        camera = self.idle_camera()
        camera.open_streams = 1
        with patch.object(HELPER, "CAMERA", camera), patch.object(camera, "_stop_proc") as stop:
            HELPER.stop_idle_cameras(HELPER.IDLE_STOP_AFTER_S * 10)
            stop.assert_not_called()

    def test_request_restarts_idle_stopped_default_camera(self):
        camera = self.idle_camera()
        camera.idle_stopped = True
        with patch.object(HELPER, "CAMERA", camera), patch.object(camera, "start") as start, patch.object(HELPER.time, "sleep"):
            self.assertIs(HELPER.selected_camera(None), camera)
            start.assert_called_once_with("/dev/video-test-a")

    def test_failed_restart_is_retried_on_next_request(self):
        camera = self.idle_camera()
        camera.idle_stopped = True
        with patch.object(HELPER, "CAMERA", camera), patch.object(camera, "start", side_effect=RuntimeError("no frames")) as start:
            with self.assertRaises(RuntimeError):
                HELPER.selected_camera(None)
            self.assertTrue(camera.idle_stopped)
            with self.assertRaises(RuntimeError):
                HELPER.selected_camera(None)
            self.assertEqual(start.call_count, 2)
