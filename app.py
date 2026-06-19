import streamlit as st
import streamlit.components.v1 as components
import os

st.set_page_config(
    page_title="Minimal Diary & Calendar",
    page_icon="📅",
    layout="wide",
    initial_sidebar_state="collapsed",
)

# Hide Streamlit header, footer, and margins
st.markdown("""
    <style>
    #MainMenu {visibility: hidden;}
    footer {visibility: hidden;}
    header {visibility: hidden;}
    .block-container {
        padding: 0 !important;
    }
    iframe {
        border: none;
        width: 100% !important;
        height: 100vh !important;
    }
    </style>
""", unsafe_allow_html=True)

# Path to the files
base_dir = os.path.dirname(__file__) if os.path.dirname(__file__) else "."
html_path = os.path.join(base_dir, "index.html")
css_path = os.path.join(base_dir, "style.css")
js_path = os.path.join(base_dir, "app.js")

# Read files
try:
    with open(html_path, "r", encoding="utf-8") as f:
        html_content = f.read()
except FileNotFoundError:
    html_content = "index.html not found"

try:
    with open(css_path, "r", encoding="utf-8") as f:
        css_content = f.read()
except FileNotFoundError:
    css_content = ""

try:
    with open(js_path, "r", encoding="utf-8") as f:
        js_content = f.read()
except FileNotFoundError:
    js_content = ""

# Inject CSS and JS into HTML
# Replace style.css link with inline style
html_content = html_content.replace(
    '<link rel="stylesheet" href="style.css">',
    f"<style>\n{css_content}\n</style>"
)

# Replace app.js script tag with inline script
html_content = html_content.replace(
    '<script src="app.js"></script>',
    f"<script>\n{js_content}\n</script>"
)

# Render HTML in Streamlit Component
components.html(html_content, height=1000, scrolling=True)
