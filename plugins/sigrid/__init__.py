"""Register the skills shipped with the Sigrid plugin in Hermes."""
from pathlib import Path


def register(ctx):
    for skill in sorted(Path(__file__).with_name("skills").glob("*/SKILL.md")):
        ctx.register_skill(skill.parent.name, skill)
