import sqlite3
from werkzeug.security import generate_password_hash
import os

DATABASE = 'mental_health_app.db'

def get_db_connection():
    """Get database connection with Row factory for easier access"""
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row  # This allows accessing columns by name
    return conn

def init_db():
    """Initialize database with all required tables"""
    conn = get_db_connection()
    
    # Create assessments table
    conn.execute('''
        CREATE TABLE IF NOT EXISTS assessments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT NOT NULL,
            tool_type TEXT NOT NULL CHECK(tool_type IN ('phq9', 'gad7')),
            score INTEGER NOT NULL,
            severity TEXT NOT NULL,
            timestamp DATETIME NOT NULL
        )
    ''')
    
    # Create bookings table
    conn.execute('''
        CREATE TABLE IF NOT EXISTS bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            preferred_datetime TEXT NOT NULL,
            help_type TEXT NOT NULL,
            contact_info TEXT NOT NULL,
            additional_info TEXT,
            status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'completed', 'cancelled')),
            timestamp DATETIME NOT NULL
        )
    ''')
    
    # Create forum table
    conn.execute('''
        CREATE TABLE IF NOT EXISTS forum (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content TEXT NOT NULL,
            parent_id INTEGER,
            timestamp DATETIME NOT NULL,
            FOREIGN KEY (parent_id) REFERENCES forum (id) ON DELETE CASCADE
        )
    ''')
    
    # Create chatbot table
    conn.execute('''
        CREATE TABLE IF NOT EXISTS chatbot (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT NOT NULL,
            user_msg TEXT NOT NULL,
            bot_msg TEXT NOT NULL,
            timestamp DATETIME NOT NULL
        )
    ''')
    
    # Create admins table
    conn.execute('''
        CREATE TABLE IF NOT EXISTS admins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Check if default admin exists, if not create one
    admin_exists = conn.execute('SELECT COUNT(*) FROM admins').fetchone()[0]
    if admin_exists == 0:
        # Create default admin account (username: admin, password: admin123)
        # In production, this should be changed immediately
        default_password_hash = generate_password_hash('admin123')
        conn.execute('''
            INSERT INTO admins (username, password_hash)
            VALUES (?, ?)
        ''', ('admin', default_password_hash))
        print("Default admin account created - Username: admin, Password: admin123")
        print("PLEASE CHANGE THE DEFAULT PASSWORD IN PRODUCTION!")
    
    conn.commit()
    conn.close()
    print("Database initialized successfully!")

if __name__ == '__main__':
    # Initialize database when run directly
    init_db()