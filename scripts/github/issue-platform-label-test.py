#!/usr/bin/env python3
"""Regression checks for issue-template types, labels, and platform mapping."""

import importlib.util
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
TEMPLATES = ROOT / ".github" / "ISSUE_TEMPLATE"
SCRIPT = Path(__file__).with_name("issue-platform-label.py")
SPEC = importlib.util.spec_from_file_location("issue_platform_label", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def load_form(name: str) -> dict:
    return yaml.safe_load((TEMPLATES / name).read_text(encoding="utf-8"))


def field(form: dict, field_id: str) -> dict:
    return next(item for item in form["body"] if item.get("id") == field_id)


class IssueTemplateTest(unittest.TestCase):
    def test_bug_report_sets_bug_type_and_current_platforms(self):
        form = load_form("bug_report.yml")
        self.assertEqual(form["labels"], ["bug"])
        self.assertEqual(form["type"], "Bug")
        self.assertEqual(form["title"], "[Bug] ")
        platform = field(form, "platform")
        self.assertEqual(platform["attributes"]["options"], ["macOS", "Windows", "Linux", "Android"])
        self.assertTrue(platform["validations"]["required"])
        for field_id in ("os_version", "steps", "expected", "actual"):
            self.assertTrue(field(form, field_id)["validations"]["required"])
        self.assertIn("API Key", form["body"][0]["attributes"]["value"])
        self.assertEqual(
            {MODULE.PLATFORM_LABELS[option] for option in platform["attributes"]["options"]},
            set(MODULE.PLATFORM_LABELS.values()),
        )

    def test_feature_request_sets_feature_type_without_changing_its_fields(self):
        form = load_form("feature_request.yml")
        self.assertEqual(form["labels"], ["enhancement"])
        self.assertEqual(form["type"], "Feature")
        self.assertEqual(form["title"], "[Feature] ")
        self.assertEqual([item["id"] for item in form["body"]], ["scenario", "experience", "alternatives"])
        self.assertTrue(field(form, "scenario")["validations"]["required"])
        self.assertTrue(field(form, "experience")["validations"]["required"])
        self.assertNotIn("validations", field(form, "alternatives"))

    def test_question_template_applies_the_question_label_and_no_issue_type(self):
        text = (TEMPLATES / "question.md").read_text(encoding="utf-8")
        front_matter = text.split("---", 2)[1]
        meta = yaml.safe_load(front_matter)
        self.assertEqual(meta["labels"], "question")
        self.assertNotIn("type", meta)
        self.assertIn("想问什么", text)

    def test_template_chooser_still_allows_blank_issues_and_security_reports(self):
        config = load_form("config.yml")
        self.assertTrue(config["blank_issues_enabled"])
        self.assertEqual(config["contact_links"][0]["name"], "Security report")


class PlatformLabelTest(unittest.TestCase):
    def test_reads_the_platform_heading_from_a_submitted_bug_report(self):
        body = "### 平台 / Platform\n\nLinux\n\n### 系统版本 / OS version\n\nUbuntu 24.04\n"
        self.assertEqual(MODULE.chosen_platform_label(body), "platform: Linux")

    def test_ignores_other_templates_and_unknown_values(self):
        self.assertIsNone(MODULE.chosen_platform_label("### 使用场景 / Use case\n\n翻译\n"))
        self.assertIsNone(MODULE.chosen_platform_label("### 平台 / Platform\n\n_No response_\n"))
        self.assertIsNone(MODULE.chosen_platform_label(""))
        self.assertIsNone(MODULE.chosen_platform_label(None))

    def test_replaces_only_a_stale_platform_label(self):
        add, remove = MODULE.platform_label_changes({"bug", "platform: macOS"}, "platform: Android")
        self.assertEqual(add, {"platform: Android"})
        self.assertEqual(remove, {"platform: macOS"})

    def test_leaves_labels_alone_when_the_form_did_not_choose_a_platform(self):
        self.assertEqual(MODULE.platform_label_changes({"bug", "platform: Linux"}, None), (set(), set()))

    def test_does_not_repeat_an_existing_platform_label(self):
        self.assertEqual(
            MODULE.platform_label_changes({"bug", "platform: Windows"}, "platform: Windows"),
            (set(), set()),
        )


if __name__ == "__main__":
    unittest.main()
