import pandas as pd

from api.notes import numbers_ok, template
from ml.data import load_psv_dir, patient_split
from tests.make_fixture import main as make


def test_split_has_no_patient_in_two_sets(tmp_path):
    make(tmp_path, 120)
    s = patient_split(load_psv_dir(tmp_path))
    assert not (s["train"] & s["val"]) and not (s["train"] & s["test"]) and not (s["val"] & s["test"])


def test_guardrail_rejects_invented_numbers():
    facts = "risk 0.82, heart rate 118 bpm, was 96 bpm"
    assert numbers_ok("Risk 0.82; heart rate rose from 96 to 118 bpm.", facts)
    assert not numbers_ok("Risk 0.82; lactate 4.1.", facts)


def test_template_states_threshold_side():
    d = [{"label": "heart rate", "latest": 118.0, "unit": "bpm", "six_hours_ago": 96.0}]
    assert "is above" in template("p1", 10, 0.9, d, 0.5)
    assert "is below" in template("p1", 10, 0.2, d, 0.5)
