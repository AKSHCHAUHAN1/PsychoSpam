from backend.main import app


def test_health_route_matches_container_health_check():
    client = app.test_client()

    for path in ("/health", "/api/health"):
        response = client.get(path)

        assert response.status_code == 200
        assert response.get_json()["status"] == "ok"


def test_frontend_root_serves_built_index(tmp_path, monkeypatch):
    (tmp_path / "index.html").write_text("<html>PsychoSpam</html>", encoding="utf-8")
    monkeypatch.setattr(app, "static_folder", str(tmp_path))

    response = app.test_client().get("/")

    assert response.status_code == 200
    assert b"PsychoSpam" in response.data
