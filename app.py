import os
from functools import wraps
import profile
from xmlrpc import client
from xmlrpc import client

from flask import Flask, jsonify, request, session, g, send_from_directory, abort, redirect
from flask_session import Session
from dotenv import load_dotenv
from supabase import create_client
from flask import Flask, jsonify, request, session, g, send_from_directory, abort, redirect

load_dotenv(".env.local")

# Supabase credentials
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
FLASK_SECRET_KEY = os.getenv("FLASK_SECRET_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("Supabase credentials are missing from .env.local")

if not FLASK_SECRET_KEY:
    raise ValueError("FLASK_SECRET_KEY is missing from .env.local")


# Flask configuration
app = Flask(__name__)

# Serve the login page and other HTML pages
@app.route("/<page>.html")
def serve_page(page):
    allowed_pages = {
        "login", "index", "dashboard", "customer",
        "customers", "orders", "new-order",
        "deliveries", "delivery", "my-deliveries",
        "riders", "routes", "payments", "reports",
        "settings", "gallons", "deposits",
        "change-password", "error"
    }

    if page not in allowed_pages:
        abort(404)

    return send_from_directory(app.root_path, f"{page}.html")


# Serve CSS files
@app.route("/css/<path:filename>")
def serve_css(filename):
    return send_from_directory(
        os.path.join(app.root_path, "css"), filename
    )


# Serve JavaScript files
@app.route("/js/<path:filename>")
def serve_js(filename):
    return send_from_directory(
        os.path.join(app.root_path, "js"), filename
    )


# Serve image files
@app.route("/images/<path:filename>")
def serve_images(filename):
    return send_from_directory(
        os.path.join(app.root_path, "images"), filename
    )


app.config["SECRET_KEY"] = FLASK_SECRET_KEY
app.config["SESSION_TYPE"] = "filesystem"
app.config["SESSION_PERMANENT"] = False
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = False  # Local development only

Session(app)


# Create a Supabase client
def get_supabase():
    return create_client(SUPABASE_URL, SUPABASE_KEY)


# Restore the logged-in user's Supabase session
def get_logged_in_client():
    access_token = session.get("access_token")
    refresh_token = session.get("refresh_token")

    if not access_token or not refresh_token:
        return None

    client = get_supabase()

    try:
        client.auth.set_session(access_token, refresh_token)

        # Save tokens again in case Supabase refreshed them
        current_session = client.auth.get_session()

        if current_session:
            session["access_token"] = current_session.access_token
            session["refresh_token"] = current_session.refresh_token

        return client

    except Exception:
        session.clear()
        return None


# Protect routes that require login
def login_required(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        client = get_logged_in_client()

        if not client:
            return jsonify({
                "status": "error",
                "message": "Please sign in first."
            }), 401

        try:
            user = client.auth.get_user(session["access_token"])

            profile_response = (
                client.table("profiles")
                .select("full_name, role")
                .eq("id", user.user.id)
                .maybe_single()
                .execute()
            )

            profile = profile_response.data

            if not profile:
                session.clear()
                return jsonify({
                    "status": "error",
                    "message": "Your account has no assigned role."
                }), 403

            g.current_user = user.user
            g.user_profile = profile
            g.supabase_client = client

            return function(*args, **kwargs)

        except Exception:
            session.clear()
            return jsonify({
                "status": "error",
                "message": "Your session has expired. Please sign in again."
            }), 401

    return wrapper


# Display the login page
@app.route("/")
def home():
    return redirect("/login.html")


# Test Supabase connection
@app.route("/test-supabase")
def test_supabase():
    try:
        client = get_supabase()

        response = (
            client.table("customers")
            .select("customer_id")
            .limit(1)
            .execute()
        )

        return jsonify({
            "status": "success",
            "message": "Supabase connection is working!",
            "records_found": len(response.data)
        })

    except Exception as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500


# LOGIN
@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "status": "error",
            "message": "Please enter your email and password."
        }), 400

    try:
        client = get_supabase()

        # Authenticate with Supabase
        auth_response = client.auth.sign_in_with_password({
            "email": email,
            "password": password
        })

        user = auth_response.user
        auth_session = auth_response.session

        if not user or not auth_session:
            return jsonify({
                "status": "error",
                "message": "Invalid email or password."
            }), 401

        # Find the user's role
        profile_response = (
            client.table("profiles")
            .select("full_name, role")
            .eq("id", user.id)
            .maybe_single()
            .execute()
        )

        profile = profile_response.data

        if not profile:
            client.auth.sign_out()
            return jsonify({
                "status": "error",
                "message": "Your account has no assigned role. Contact the administrator."
            }), 403

        # Only allow the roles supported by AguaVita
        if profile["role"] not in ["owner", "staff", "rider"]:
            client.auth.sign_out()
            return jsonify({
                "status": "error",
                "message": "Your account role is not authorized."
            }), 403

        # Start a Flask session
        session.clear()
        session["access_token"] = auth_session.access_token
        session["refresh_token"] = auth_session.refresh_token
        session["user_id"] = user.id
        session["role"] = profile["role"]
        session["full_name"] = profile["full_name"]

        return jsonify({
            "status": "success",
            "message": "Login successful!",
            "full_name": profile["full_name"],
            "role": profile["role"]
        })

    except Exception:
        return jsonify({
            "status": "error",
            "message": "Invalid email or password. Please try again."
        }), 401


# CHECK CURRENT LOGIN
@app.route("/api/me")
@login_required
def current_user():
    return jsonify({
        "status": "success",
        "user_id": g.current_user.id,
        "full_name": g.user_profile["full_name"],
        "role": g.user_profile["role"]
    })


# LOGOUT
@app.route("/api/logout", methods=["POST"])
def logout():
    client = get_logged_in_client()

    try:
        if client:
            client.auth.sign_out()
    except Exception:
        pass

    session.clear()

    return jsonify({
        "status": "success",
        "message": "You have been signed out."
    })

# CUSTOMER MANAGEMENT API

def customer_access_required():
    return g.user_profile["role"] in ["owner", "staff"]


# GET CUSTOMERS
@app.route("/api/customers", methods=["GET"])
@login_required
def get_customers():
    if not customer_access_required():
        return jsonify({
            "status": "error",
            "message": "You are not authorized to view customers."
        }), 403

    try:
        response = (
            g.supabase_client.table("customers")
            .select("customer_id, name, contact_number, address, created_at")
            .order("customer_id", desc=True)
            .execute()
        )

        customers = []

        for c in response.data:
            customers.append({
                "id": f"CUS-{c['customer_id']:03d}",
                "customer_id": c["customer_id"],
                "name": c["name"],
                "phone": c["contact_number"],
                "address": c["address"],
                "orders": 0,
                "balance": 0,
                "deposits": 0
            })

        return jsonify(customers)

    except Exception as error:
        app.logger.exception("GET CUSTOMERS ERROR")

        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500


# ADD CUSTOMER
@app.route("/api/customers", methods=["POST"])
@login_required
def add_customer():
    if not customer_access_required():
        return jsonify({
            "status": "error",
            "message": "You are not authorized to add customers."
        }), 403

    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    phone = data.get("phone", "").strip()
    address = data.get("address", "").strip()

    if not name or not phone or not address:
        return jsonify({
            "status": "error",
            "message": "Please complete all customer fields."
        }), 400

    if len(name) > 80 or len(address) > 120:
        return jsonify({
            "status": "error",
            "message": "Name or address is too long."
        }), 400

    if not phone.isdigit() or len(phone) != 11 or not phone.startswith("09"):
        return jsonify({
            "status": "error",
            "message": "Please enter a valid 11-digit Philippine mobile number."
        }), 400

    try:
        response = (
            g.supabase_client.table("customers")
            .insert({
                "name": name,
                "contact_number": phone,
                "address": address
            })
            .execute()
        )

        c = response.data[0]

        return jsonify({
            "status": "success",
            "message": "Customer added successfully!",
            "customer": {
                "id": f"CUS-{c['customer_id']:03d}",
                "customer_id": c["customer_id"],
                "name": c["name"],
                "phone": c["contact_number"],
                "address": c["address"],
                "orders": 0,
                "balance": 0,
                "deposits": 0
            }
        }), 201

    except Exception:
        return jsonify({
            "status": "error",
            "message": "Unable to save customer. Please try again."
        }), 500

@app.route("/api/customers/<customer_code>", methods=["GET"])
@login_required
def get_customer(customer_code):
    if not customer_access_required():
        return jsonify({
            "status": "error",
            "message": "You are not authorized to view customers."
        }), 403

    try:
        # Convert CUS-001 into database ID 1
        if not customer_code.startswith("CUS-"):
            return jsonify({
                "status": "error",
                "message": "Invalid customer ID."
            }), 400

        customer_id = int(customer_code.replace("CUS-", ""))

        response = (
            g.supabase_client.table("customers")
            .select("customer_id, name, contact_number, address, created_at")
            .eq("customer_id", customer_id)
            .maybe_single()
            .execute()
        )

        c = response.data

        if not c:
            return jsonify({
                "status": "error",
                "message": "Customer not found."
            }), 404

        return jsonify({
            "id": f"CUS-{c['customer_id']:03d}",
            "customer_id": c["customer_id"],
            "name": c["name"],
            "phone": c["contact_number"],
            "address": c["address"],
            "orders": 0,
            "balance": 0,
            "deposits": 0
        })

    except ValueError:
        return jsonify({
            "status": "error",
            "message": "Invalid customer ID."
        }), 400

    except Exception:
        app.logger.exception("GET CUSTOMER ERROR")
        return jsonify({
            "status": "error",
            "message": "Unable to retrieve customer."
        }), 500


@app.route("/api/customers/<customer_code>", methods=["PUT"])
@login_required
def update_customer(customer_code):
    if not customer_access_required():
        return jsonify({
            "status": "error",
            "message": "You are not authorized to update customers."
        }), 403

    try:
        if not customer_code.startswith("CUS-"):
            return jsonify({
                "status": "error",
                "message": "Invalid customer ID."
            }), 400

        customer_id = int(customer_code.replace("CUS-", ""))

        data = request.get_json(silent=True) or {}

        name = data.get("name", "").strip()
        phone = data.get("phone", "").strip()
        address = data.get("address", "").strip()

        if not name or not phone or not address:
            return jsonify({
                "status": "error",
                "message": "Please complete all customer fields."
            }), 400

        if len(name) > 80 or len(address) > 120:
            return jsonify({
                "status": "error",
                "message": "Name or address is too long."
            }), 400

        if not phone.isdigit() or len(phone) != 11 or not phone.startswith("09"):
            return jsonify({
                "status": "error",
                "message": "Please enter a valid 11-digit Philippine mobile number."
            }), 400

        response = (
            g.supabase_client.table("customers")
            .update({
                "name": name,
                "contact_number": phone,
                "address": address
            })
            .eq("customer_id", customer_id)
            .execute()
        )

        if not response.data:
            return jsonify({
                "status": "error",
                "message": "Customer not found."
            }), 404

        c = response.data[0]

        return jsonify({
            "status": "success",
            "message": "Customer updated successfully!",
            "customer": {
                "id": f"CUS-{c['customer_id']:03d}",
                "customer_id": c["customer_id"],
                "name": c["name"],
                "phone": c["contact_number"],
                "address": c["address"],
                "orders": 0,
                "balance": 0,
                "deposits": 0
            }
        }), 200

    except ValueError:
        return jsonify({
            "status": "error",
            "message": "Invalid customer ID."
        }), 400

    except Exception:
        app.logger.exception("UPDATE CUSTOMER ERROR")
        return jsonify({
            "status": "error",
            "message": "Unable to update customer. Please try again."
        }), 500


if __name__ == "__main__":
    app.run(debug=True)