"""QR Code Generator - application de bureau.

Génère des QR codes pour :
  - un réseau Wi-Fi (SSID, mot de passe, sécurité, réseau masqué)
  - un site web (URL)

Lancement : python qrcode_app.py
"""

from __future__ import annotations

import os
import re
from tkinter import filedialog, messagebox

import customtkinter as ctk
import qrcode
from qrcode.constants import ERROR_CORRECT_M
from PIL import Image

APP_TITLE = "QR Code Generator"
PREVIEW_SIZE = 300

SECURITY_OPTIONS = {
    "WPA/WPA2/WPA3": "WPA",
    "WEP": "WEP",
    "Aucune (réseau ouvert)": "nopass",
}


# --------------------------------------------------------------------------- #
#  Construction des données encodées dans le QR code
# --------------------------------------------------------------------------- #
def _escape_wifi(value: str) -> str:
    """Échappe les caractères spéciaux du format WIFI: (\\ ; , : ")."""
    return re.sub(r'([\\;,:"])', r"\\\1", value)


def build_wifi_payload(ssid: str, password: str, security: str, hidden: bool) -> str:
    if not ssid:
        raise ValueError("Le nom du réseau (SSID) est obligatoire.")
    if security != "nopass" and not password:
        raise ValueError("Le mot de passe est obligatoire pour un réseau sécurisé.")
    if security == "WPA" and not 8 <= len(password) <= 63:
        raise ValueError("Un mot de passe WPA doit contenir entre 8 et 63 caractères.")

    payload = f"WIFI:T:{security};S:{_escape_wifi(ssid)};"
    if security != "nopass":
        payload += f"P:{_escape_wifi(password)};"
    if hidden:
        payload += "H:true;"
    return payload + ";"


def build_url_payload(url: str) -> str:
    url = url.strip()
    if not url:
        raise ValueError("L'URL est obligatoire.")
    if " " in url:
        raise ValueError("L'URL ne doit pas contenir d'espaces.")
    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", url):
        url = "https://" + url
    if not re.match(r"^https?://[^/\s]+\.[^/\s]+", url) and "localhost" not in url:
        raise ValueError("L'URL ne semble pas valide (ex : https://exemple.com).")
    return url


def make_qr_image(data: str, fg: str = "black", bg: str = "white") -> Image.Image:
    qr = qrcode.QRCode(error_correction=ERROR_CORRECT_M, box_size=10, border=4)
    qr.add_data(data)
    qr.make(fit=True)
    return qr.make_image(fill_color=fg, back_color=bg).convert("RGB")


# --------------------------------------------------------------------------- #
#  Formulaires
# --------------------------------------------------------------------------- #
class WifiForm(ctk.CTkFrame):
    def __init__(self, master, on_change):
        super().__init__(master, fg_color="transparent")
        self.columnconfigure(0, weight=1)

        ctk.CTkLabel(self, text="Nom du réseau (SSID)", anchor="w").grid(
            row=0, column=0, sticky="ew", pady=(0, 4))
        self.ssid = ctk.CTkEntry(self, placeholder_text="Ma-Box-Wifi")
        self.ssid.grid(row=1, column=0, sticky="ew", pady=(0, 12))

        ctk.CTkLabel(self, text="Sécurité", anchor="w").grid(
            row=2, column=0, sticky="ew", pady=(0, 4))
        self.security = ctk.CTkOptionMenu(
            self, values=list(SECURITY_OPTIONS), command=lambda _: self._toggle_password())
        self.security.grid(row=3, column=0, sticky="ew", pady=(0, 12))

        self.pwd_label = ctk.CTkLabel(self, text="Mot de passe", anchor="w")
        self.pwd_label.grid(row=4, column=0, sticky="ew", pady=(0, 4))
        pwd_row = ctk.CTkFrame(self, fg_color="transparent")
        pwd_row.grid(row=5, column=0, sticky="ew", pady=(0, 12))
        pwd_row.columnconfigure(0, weight=1)
        self.password = ctk.CTkEntry(pwd_row, show="•", placeholder_text="Mot de passe Wi-Fi")
        self.password.grid(row=0, column=0, sticky="ew")
        self.show_pwd = ctk.CTkCheckBox(pwd_row, text="Afficher", width=80,
                                        command=self._toggle_show)
        self.show_pwd.grid(row=0, column=1, padx=(8, 0))

        self.hidden = ctk.CTkCheckBox(self, text="Réseau masqué (SSID non diffusé)",
                                      command=on_change)
        self.hidden.grid(row=6, column=0, sticky="w")

        for entry in (self.ssid, self.password):
            entry.bind("<KeyRelease>", lambda _e: on_change())
        self._on_change = on_change

    def _toggle_show(self):
        self.password.configure(show="" if self.show_pwd.get() else "•")

    def _toggle_password(self):
        state = "disabled" if self._security_code() == "nopass" else "normal"
        self.password.configure(state=state)
        self._on_change()

    def _security_code(self) -> str:
        return SECURITY_OPTIONS[self.security.get()]

    def payload(self) -> str:
        return build_wifi_payload(
            self.ssid.get(), self.password.get(), self._security_code(), bool(self.hidden.get()))

    def default_filename(self) -> str:
        name = re.sub(r"[^\w-]+", "_", self.ssid.get()).strip("_") or "wifi"
        return f"wifi_{name}.png"


class UrlForm(ctk.CTkFrame):
    def __init__(self, master, on_change):
        super().__init__(master, fg_color="transparent")
        self.columnconfigure(0, weight=1)

        ctk.CTkLabel(self, text="Adresse du site web", anchor="w").grid(
            row=0, column=0, sticky="ew", pady=(0, 4))
        self.url = ctk.CTkEntry(self, placeholder_text="https://exemple.com")
        self.url.grid(row=1, column=0, sticky="ew", pady=(0, 8))
        self.url.bind("<KeyRelease>", lambda _e: on_change())

        ctk.CTkLabel(
            self, text="Astuce : « https:// » est ajouté automatiquement s'il manque.",
            text_color="gray60", anchor="w", font=ctk.CTkFont(size=12),
        ).grid(row=2, column=0, sticky="ew")

    def payload(self) -> str:
        return build_url_payload(self.url.get())

    def default_filename(self) -> str:
        try:
            host = re.sub(r"^https?://", "", build_url_payload(self.url.get())).split("/")[0]
        except ValueError:
            host = "site"
        host = re.sub(r"[^\w-]+", "_", host).strip("_") or "site"
        return f"site_{host}.png"


# --------------------------------------------------------------------------- #
#  Application
# --------------------------------------------------------------------------- #
class QRCodeApp(ctk.CTk):
    def __init__(self):
        super().__init__()
        ctk.set_appearance_mode("system")
        ctk.set_default_color_theme("blue")

        self.title(APP_TITLE)
        self.geometry("820x500")
        self.minsize(760, 470)

        self.current_image: Image.Image | None = None
        self.fg_color = "#000000"
        self.bg_color = "#FFFFFF"

        self.columnconfigure(0, weight=1)
        self.columnconfigure(1, weight=0)
        self.rowconfigure(0, weight=1)

        self._build_left_panel()
        self._build_right_panel()
        self._select_type("Wi-Fi")

    # ---------- UI ---------- #
    def _build_left_panel(self):
        left = ctk.CTkFrame(self)
        left.grid(row=0, column=0, sticky="nsew", padx=(16, 8), pady=16)
        left.columnconfigure(0, weight=1)
        left.rowconfigure(2, weight=1)

        ctk.CTkLabel(left, text="Type de QR code",
                     font=ctk.CTkFont(size=18, weight="bold")).grid(
            row=0, column=0, sticky="w", padx=20, pady=(20, 8))

        self.type_selector = ctk.CTkSegmentedButton(
            left, values=["Wi-Fi", "Site web"], command=self._select_type)
        self.type_selector.grid(row=1, column=0, sticky="ew", padx=20, pady=(0, 16))

        self.form_container = ctk.CTkFrame(left, fg_color="transparent")
        self.form_container.grid(row=2, column=0, sticky="nsew", padx=20)
        self.form_container.columnconfigure(0, weight=1)

        self.forms = {
            "Wi-Fi": WifiForm(self.form_container, self._refresh_preview),
            "Site web": UrlForm(self.form_container, self._refresh_preview),
        }

        colors = ctk.CTkFrame(left, fg_color="transparent")
        colors.grid(row=3, column=0, sticky="ew", padx=20, pady=(8, 20))
        ctk.CTkLabel(colors, text="Couleurs :").pack(side="left", padx=(0, 8))
        self.fg_btn = ctk.CTkButton(colors, text="QR code", width=90,
                                    command=lambda: self._pick_color("fg"))
        self.fg_btn.pack(side="left", padx=4)
        self.bg_btn = ctk.CTkButton(colors, text="Fond", width=90,
                                    command=lambda: self._pick_color("bg"))
        self.bg_btn.pack(side="left", padx=4)
        ctk.CTkButton(colors, text="Réinitialiser", width=90, fg_color="gray40",
                      hover_color="gray30", command=self._reset_colors).pack(side="left", padx=4)

    def _build_right_panel(self):
        right = ctk.CTkFrame(self)
        right.grid(row=0, column=1, sticky="ns", padx=(8, 16), pady=16)

        ctk.CTkLabel(right, text="Aperçu",
                     font=ctk.CTkFont(size=18, weight="bold")).pack(pady=(20, 10), padx=20)

        self.placeholder = ctk.CTkImage(
            Image.new("RGB", (PREVIEW_SIZE, PREVIEW_SIZE), "#e5e5e5"),
            size=(PREVIEW_SIZE, PREVIEW_SIZE))
        self.preview = ctk.CTkLabel(right, text="", image=self.placeholder)
        self.preview.pack(padx=20)

        self.status = ctk.CTkLabel(right, text="", text_color="gray60", wraplength=PREVIEW_SIZE,
                                   font=ctk.CTkFont(size=12))
        self.status.pack(padx=20, pady=(8, 8))

        self.save_btn = ctk.CTkButton(right, text="💾  Enregistrer en PNG", height=38,
                                      command=self._save, state="disabled")
        self.save_btn.pack(fill="x", padx=20, pady=(0, 20))

    # ---------- Logique ---------- #
    def _active_form(self):
        return self.forms[self.type_selector.get()]

    def _select_type(self, choice: str):
        self.type_selector.set(choice)
        for form in self.forms.values():
            form.grid_forget()
        self.forms[choice].grid(row=0, column=0, sticky="nsew")
        self._refresh_preview()

    def _refresh_preview(self):
        try:
            data = self._active_form().payload()
        except ValueError as exc:
            self.current_image = None
            self.preview.configure(image=self.placeholder)
            self.status.configure(text=str(exc), text_color="#d9822b")
            self.save_btn.configure(state="disabled")
            return

        self.current_image = make_qr_image(data, self.fg_color, self.bg_color)
        self.preview.configure(image=ctk.CTkImage(self.current_image,
                                                  size=(PREVIEW_SIZE, PREVIEW_SIZE)))
        self.status.configure(text="✓ QR code prêt", text_color="#2fa572")
        self.save_btn.configure(state="normal")

    def _pick_color(self, which: str):
        from tkinter import colorchooser
        initial = self.fg_color if which == "fg" else self.bg_color
        color = colorchooser.askcolor(color=initial, title="Choisir une couleur")[1]
        if not color:
            return
        if which == "fg":
            self.fg_color = color
        else:
            self.bg_color = color
        self._refresh_preview()

    def _reset_colors(self):
        self.fg_color, self.bg_color = "#000000", "#FFFFFF"
        self._refresh_preview()

    def _save(self):
        if self.current_image is None:
            return
        path = filedialog.asksaveasfilename(
            title="Enregistrer le QR code",
            defaultextension=".png",
            initialfile=self._active_form().default_filename(),
            filetypes=[("Image PNG", "*.png")],
        )
        if not path:
            return
        self.current_image.save(path)
        self.status.configure(text=f"✓ Enregistré : {os.path.basename(path)}",
                              text_color="#2fa572")
        if messagebox.askyesno(APP_TITLE, f"QR code enregistré :\n{path}\n\nOuvrir le dossier ?"):
            folder = os.path.dirname(path)
            if hasattr(os, "startfile"):
                os.startfile(folder)  # Windows
            else:
                import subprocess, sys
                subprocess.Popen(["open" if sys.platform == "darwin" else "xdg-open", folder])


if __name__ == "__main__":
    QRCodeApp().mainloop()
