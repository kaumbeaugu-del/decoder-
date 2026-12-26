import tkinter as tk
from tkinter import messagebox

# --- Your Dictionary ---
num_to_eng = {
    "2": "A", "22": "B", "222": "C", "3": "D", "33": "E", "333": "F",
    "4": "G", "44": "H", "444": "I", "5": "J", "55": "K", "555": "L",
    "6": "M", "66": "N", "666": "O", "7": "P", "77": "Q", "777": "R", "7777": "S",
    "8": "T", "88": "U", "888": "V", "9": "W", "99": "X", "999": "Y", "9999": "Z",
    "0": " "
}
eng_to_num = {v: k for k, v in num_to_eng.items()}

# --- Logic Functions ---
def handle_decode():
    raw_input = entry_input.get().strip()
    if not raw_input:
        return
    tokens = [t.strip() for t in raw_input.split(',')]
    result = "".join([num_to_eng.get(t, "?") for t in tokens])
    label_output.config(text=result)

def handle_encode():
    raw_input = entry_input.get().strip().upper()
    if not raw_input:
        return
    encoded = [eng_to_num.get(char, "?") for char in raw_input]
    label_output.config(text=",".join(encoded))

# --- GUI Setup ---
root = tk.Tk()
root.title("Secret Number Translator")
root.geometry("400x350")
root.configure(bg="#2c3e50") # Dark sleek background

# Header
header = tk.Label(root, text="CODE DECODER", fg="white", bg="#2c3e50", font=("Arial", 16, "bold"))
header.pack(pady=10)

# Input Label
tk.Label(root, text="Enter Text or Numbers:", fg="#ecf0f1", bg="#2c3e50").pack()
entry_input = tk.Entry(root, width=40, font=("Arial", 12))
entry_input.pack(pady=5)

# Buttons Frame
btn_frame = tk.Frame(root, bg="#2c3e50")
btn_frame.pack(pady=15)

decode_btn = tk.Button(btn_frame, text="Decode (Num -> Eng)", command=handle_decode, bg="#e67e22", fg="white", width=20)
decode_btn.pack(side=tk.LEFT, padx=5)

encode_btn = tk.Button(btn_frame, text="Encode (Eng -> Num)", command=handle_encode, bg="#27ae60", fg="white", width=20)
encode_btn.pack(side=tk.LEFT, padx=5)

# Output Section
tk.Label(root, text="Result:", fg="#ecf0f1", bg="#2c3e50").pack()
label_output = tk.Label(root, text="", fg="#f1c40f", bg="#34495e", font=("Courier", 14, "bold"), wraplength=350, height=4, width=35)
label_output.pack(pady=10)

root.mainloop()
