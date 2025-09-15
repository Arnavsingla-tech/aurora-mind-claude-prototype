from flask import Flask, render_template, request, jsonify, session, redirect, url_for, flash
from werkzeug.security import generate_password_hash, check_password_hash
import sqlite3
import json
import uuid
from datetime import datetime
import re
from models import init_db, get_db_connection

# Initialize Flask app
app = Flask(__name__)
app.secret_key = 'your-secret-key-change-in-production'  # Change this in production

# Initialize database on startup
init_db()

# Crisis keywords for chatbot detection
CRISIS_KEYWORDS = [
    'suicide', 'kill myself', 'end my life', 'want to die', 'better off dead',
    'hurt myself', 'self harm', 'cutting', 'overdose', 'jump off'
]

# Emergency resources
EMERGENCY_RESOURCES = {
    'crisis_line': '988 - Suicide & Crisis Lifeline',
    'text_line': 'Text HOME to 741741 - Crisis Text Line',
    'emergency': '911 - Emergency Services',
    'campus_security': 'Call Campus Security immediately'
}

def detect_crisis(message):
    """Detect if user message contains crisis keywords"""
    message_lower = message.lower()
    return any(keyword in message_lower for keyword in CRISIS_KEYWORDS)

def get_chatbot_response(user_message):
    """Generate appropriate chatbot response based on user input"""
    message_lower = user_message.lower()
    
    # Crisis detection
    if detect_crisis(user_message):
        return {
            'message': "I'm concerned about what you've shared. Please reach out for immediate help:",
            'resources': EMERGENCY_RESOURCES,
            'is_crisis': True
        }
    
    # Greeting responses
    if any(word in message_lower for word in ['hello', 'hi', 'hey', 'good morning', 'good afternoon']):
        return {
            'message': "Hello! I'm here to provide support and resources. How are you feeling today?",
            'is_crisis': False
        }
    
    # Anxiety-related responses
    if any(word in message_lower for word in ['anxious', 'anxiety', 'worried', 'panic', 'nervous']):
        return {
            'message': "It sounds like you're experiencing anxiety. That's completely valid. Try some deep breathing exercises: breathe in for 4 counts, hold for 4, breathe out for 4. Remember, anxiety is temporary and you can get through this.",
            'is_crisis': False
        }
    
    # Depression-related responses
    if any(word in message_lower for word in ['depressed', 'sad', 'down', 'hopeless', 'empty']):
        return {
            'message': "I hear that you're going through a difficult time. These feelings are valid, and you're not alone. Consider reaching out to a counselor or trusted friend. Small steps like getting outside or engaging in one activity you used to enjoy can help.",
            'is_crisis': False
        }
    
    # Stress-related responses
    if any(word in message_lower for word in ['stressed', 'overwhelmed', 'pressure', 'exam', 'assignment']):
        return {
            'message': "Academic stress is very common among college students. Try breaking large tasks into smaller, manageable steps. Don't forget to take breaks and prioritize self-care. Your mental health is just as important as your grades.",
            'is_crisis': False
        }
    
    # Sleep-related responses
    if any(word in message_lower for word in ['sleep', 'insomnia', 'tired', 'exhausted']):
        return {
            'message': "Sleep issues can significantly impact mental health. Try maintaining a regular sleep schedule, avoiding screens before bed, and creating a relaxing bedtime routine. If problems persist, consider speaking with a healthcare provider.",
            'is_crisis': False
        }
    
    # Default supportive response
    return {
        'message': "Thank you for sharing with me. Remember that seeking help is a sign of strength, not weakness. If you'd like to explore resources or talk to a professional, I'm here to help you find the right support.",
        'is_crisis': False
    }

# Routes

@app.route('/')
def home():
    """Home page with links to all features"""
    return render_template('home.html')

@app.route('/chatbot')
def chatbot():
    """Chatbot interface page"""
    return render_template('chatbot.html')

@app.route('/chat', methods=['POST'])
def chat():
    """Handle chatbot conversation via AJAX"""
    data = request.json
    user_message = data.get('message', '')
    
    if not user_message.strip():
        return jsonify({'error': 'Empty message'}), 400
    
    # Generate session ID if not exists
    if 'chat_session_id' not in session:
        session['chat_session_id'] = str(uuid.uuid4())
    
    # Get bot response
    bot_response = get_chatbot_response(user_message)
    
    # Store conversation in database
    conn = get_db_connection()
    conn.execute('''
        INSERT INTO chatbot (session_id, user_msg, bot_msg, timestamp)
        VALUES (?, ?, ?, ?)
    ''', (session['chat_session_id'], user_message, json.dumps(bot_response), datetime.now()))
    conn.commit()
    conn.close()
    
    return jsonify(bot_response)

@app.route('/assessment')
def assessment():
    """Assessment selection page"""
    return render_template('assessment.html')

@app.route('/assessment/phq9')
def phq9():
    """PHQ-9 Depression Assessment"""
    return render_template('phq9.html')

@app.route('/assessment/gad7')
def gad7():
    """GAD-7 Anxiety Assessment"""
    return render_template('gad7.html')

@app.route('/submit_assessment', methods=['POST'])
def submit_assessment():
    """Process assessment submissions"""
    assessment_type = request.form.get('assessment_type')
    
    if assessment_type == 'phq9':
        # PHQ-9 scoring
        score = 0
        for i in range(1, 10):  # Questions 1-9
            score += int(request.form.get(f'q{i}', 0))
        
        # Determine severity
        if score <= 4:
            severity = 'Minimal depression'
        elif score <= 9:
            severity = 'Mild depression'
        elif score <= 14:
            severity = 'Moderate depression'
        elif score <= 19:
            severity = 'Moderately severe depression'
        else:
            severity = 'Severe depression'
    
    elif assessment_type == 'gad7':
        # GAD-7 scoring
        score = 0
        for i in range(1, 8):  # Questions 1-7
            score += int(request.form.get(f'q{i}', 0))
        
        # Determine severity
        if score <= 4:
            severity = 'Minimal anxiety'
        elif score <= 9:
            severity = 'Mild anxiety'
        elif score <= 14:
            severity = 'Moderate anxiety'
        else:
            severity = 'Severe anxiety'
    
    else:
        return jsonify({'error': 'Invalid assessment type'}), 400
    
    # Generate session ID for assessment
    assessment_session_id = str(uuid.uuid4())
    
    # Store results in database
    conn = get_db_connection()
    conn.execute('''
        INSERT INTO assessments (session_id, tool_type, score, severity, timestamp)
        VALUES (?, ?, ?, ?, ?)
    ''', (assessment_session_id, assessment_type, score, severity, datetime.now()))
    conn.commit()
    conn.close()
    
    # Store session ID for viewing past results
    if 'assessment_sessions' not in session:
        session['assessment_sessions'] = []
    session['assessment_sessions'].append(assessment_session_id)
    
    return render_template('assessment_results.html', 
                         assessment_type=assessment_type.upper(),
                         score=score, 
                         severity=severity,
                         session_id=assessment_session_id)

@app.route('/past_assessments')
def past_assessments():
    """View past assessment results"""
    if 'assessment_sessions' not in session:
        return render_template('past_assessments.html', assessments=[])
    
    conn = get_db_connection()
    assessments = []
    for session_id in session['assessment_sessions']:
        result = conn.execute('''
            SELECT tool_type, score, severity, timestamp 
            FROM assessments 
            WHERE session_id = ?
            ORDER BY timestamp DESC
        ''', (session_id,)).fetchone()
        if result:
            assessments.append({
                'tool_type': result['tool_type'].upper(),
                'score': result['score'],
                'severity': result['severity'],
                'timestamp': result['timestamp']
            })
    conn.close()
    
    return render_template('past_assessments.html', assessments=assessments)

@app.route('/resources')
def resources():
    """Mental health resources hub"""
    # Load resources from JSON file or database
    resources_data = {
        'videos': [
            {
                'title': 'Understanding Anxiety',
                'url': 'https://www.youtube.com/embed/jryCoo0BrRk',
                'category': 'anxiety',
                'language': 'english'
            },
            {
                'title': 'Mindfulness for Students',
                'url': 'https://www.youtube.com/embed/ZToicYcHIOU',
                'category': 'mindfulness',
                'language': 'english'
            }
        ],
        'articles': [
            {
                'title': 'Coping with College Stress',
                'content': 'College can be overwhelming, but there are effective strategies to manage stress...',
                'category': 'stress',
                'language': 'english'
            },
            {
                'title': 'Building Healthy Sleep Habits',
                'content': 'Good sleep hygiene is crucial for mental health and academic performance...',
                'category': 'sleep',
                'language': 'english'
            }
        ],
        'audio': [
            {
                'title': 'Guided Meditation for Anxiety',
                'description': '10-minute guided meditation to help manage anxiety',
                'category': 'anxiety',
                'language': 'english'
            }
        ]
    }
    
    return render_template('resources.html', resources=resources_data)

@app.route('/booking')
def booking():
    """Counselor booking page"""
    return render_template('booking.html')

@app.route('/submit_booking', methods=['POST'])
def submit_booking():
    """Process booking requests"""
    preferred_datetime = request.form.get('preferred_datetime')
    help_type = request.form.get('help_type')
    contact_info = request.form.get('contact_info')
    additional_info = request.form.get('additional_info', '')
    
    # Store booking request
    conn = get_db_connection()
    conn.execute('''
        INSERT INTO bookings (preferred_datetime, help_type, contact_info, additional_info, status, timestamp)
        VALUES (?, ?, ?, ?, ?, ?)
    ''', (preferred_datetime, help_type, contact_info, additional_info, 'pending', datetime.now()))
    conn.commit()
    conn.close()
    
    flash('Booking request submitted successfully! A counselor will contact you soon.', 'success')
    return redirect(url_for('booking'))

@app.route('/forum')
def forum():
    """Peer support forum"""
    page = request.args.get('page', 1, type=int)
    search = request.args.get('search', '')
    per_page = 10
    
    conn = get_db_connection()
    
    # Build query with search functionality
    if search:
        posts = conn.execute('''
            SELECT id, content, timestamp, 
                   (SELECT COUNT(*) FROM forum f2 WHERE f2.parent_id = forum.id) as reply_count
            FROM forum 
            WHERE parent_id IS NULL AND content LIKE ? 
            ORDER BY timestamp DESC 
            LIMIT ? OFFSET ?
        ''', (f'%{search}%', per_page, (page - 1) * per_page)).fetchall()
        
        total_posts = conn.execute('''
            SELECT COUNT(*) as count FROM forum 
            WHERE parent_id IS NULL AND content LIKE ?
        ''', (f'%{search}%',)).fetchone()['count']
    else:
        posts = conn.execute('''
            SELECT id, content, timestamp,
                   (SELECT COUNT(*) FROM forum f2 WHERE f2.parent_id = forum.id) as reply_count
            FROM forum 
            WHERE parent_id IS NULL 
            ORDER BY timestamp DESC 
            LIMIT ? OFFSET ?
        ''', (per_page, (page - 1) * per_page)).fetchall()
        
        total_posts = conn.execute('''
            SELECT COUNT(*) as count FROM forum WHERE parent_id IS NULL
        ''').fetchone()['count']
    
    conn.close()
    
    # Calculate pagination
    total_pages = (total_posts + per_page - 1) // per_page
    
    return render_template('forum.html', 
                         posts=posts, 
                         current_page=page,
                         total_pages=total_pages,
                         search=search)

@app.route('/forum/post/<int:post_id>')
def forum_post(post_id):
    """View individual forum post with replies"""
    conn = get_db_connection()
    
    # Get main post
    post = conn.execute('SELECT * FROM forum WHERE id = ? AND parent_id IS NULL', (post_id,)).fetchone()
    if not post:
        flash('Post not found.', 'error')
        return redirect(url_for('forum'))
    
    # Get replies
    replies = conn.execute('''
        SELECT * FROM forum WHERE parent_id = ? ORDER BY timestamp ASC
    ''', (post_id,)).fetchall()
    
    conn.close()
    
    return render_template('forum_post.html', post=post, replies=replies)

@app.route('/forum/create', methods=['POST'])
def create_post():
    """Create new forum post"""
    content = request.form.get('content')
    parent_id = request.form.get('parent_id')  # For replies
    
    if not content or len(content.strip()) < 10:
        flash('Post content must be at least 10 characters long.', 'error')
        return redirect(request.referrer or url_for('forum'))
    
    # Basic content moderation (remove potentially harmful content)
    if any(word in content.lower() for word in CRISIS_KEYWORDS):
        flash('Your post contains concerning content. Please reach out for immediate help using our crisis resources.', 'warning')
        return redirect(url_for('forum'))
    
    conn = get_db_connection()
    conn.execute('''
        INSERT INTO forum (content, parent_id, timestamp)
        VALUES (?, ?, ?)
    ''', (content, parent_id if parent_id else None, datetime.now()))
    conn.commit()
    conn.close()
    
    flash('Post created successfully!', 'success')
    
    if parent_id:
        return redirect(url_for('forum_post', post_id=parent_id))
    else:
        return redirect(url_for('forum'))

@app.route('/admin/login')
def admin_login():
    """Admin login page"""
    return render_template('admin_login.html')

@app.route('/admin/authenticate', methods=['POST'])
def admin_authenticate():
    """Process admin login"""
    username = request.form.get('username')
    password = request.form.get('password')
    
    conn = get_db_connection()
    admin = conn.execute('''
        SELECT * FROM admins WHERE username = ?
    ''', (username,)).fetchone()
    conn.close()
    
    if admin and check_password_hash(admin['password_hash'], password):
        session['admin_logged_in'] = True
        session['admin_username'] = username
        return redirect(url_for('admin_dashboard'))
    else:
        flash('Invalid credentials', 'error')
        return redirect(url_for('admin_login'))

@app.route('/admin/dashboard')
def admin_dashboard():
    """Admin dashboard with statistics"""
    if not session.get('admin_logged_in'):
        return redirect(url_for('admin_login'))
    
    conn = get_db_connection()
    
    # Get statistics
    stats = {}
    
    # Chatbot usage
    stats['total_chat_sessions'] = conn.execute('''
        SELECT COUNT(DISTINCT session_id) FROM chatbot
    ''').fetchone()[0]
    
    stats['total_chat_messages'] = conn.execute('''
        SELECT COUNT(*) FROM chatbot
    ''').fetchone()[0]
    
    # Assessment statistics
    stats['total_assessments'] = conn.execute('''
        SELECT COUNT(*) FROM assessments
    ''').fetchone()[0]
    
    stats['phq9_count'] = conn.execute('''
        SELECT COUNT(*) FROM assessments WHERE tool_type = 'phq9'
    ''').fetchone()[0]
    
    stats['gad7_count'] = conn.execute('''
        SELECT COUNT(*) FROM assessments WHERE tool_type = 'gad7'
    ''').fetchone()[0]
    
    # Booking statistics
    stats['total_bookings'] = conn.execute('''
        SELECT COUNT(*) FROM bookings
    ''').fetchone()[0]
    
    stats['pending_bookings'] = conn.execute('''
        SELECT COUNT(*) FROM bookings WHERE status = 'pending'
    ''').fetchone()[0]
    
    # Forum statistics
    stats['total_posts'] = conn.execute('''
        SELECT COUNT(*) FROM forum WHERE parent_id IS NULL
    ''').fetchone()[0]
    
    stats['total_replies'] = conn.execute('''
        SELECT COUNT(*) FROM forum WHERE parent_id IS NOT NULL
    ''').fetchone()[0]
    
    # Recent activities
    recent_bookings = conn.execute('''
        SELECT * FROM bookings ORDER BY timestamp DESC LIMIT 10
    ''').fetchall()
    
    recent_posts = conn.execute('''
        SELECT * FROM forum WHERE parent_id IS NULL ORDER BY timestamp DESC LIMIT 10
    ''').fetchall()
    
    conn.close()
    
    return render_template('admin_dashboard.html', 
                         stats=stats,
                         recent_bookings=recent_bookings,
                         recent_posts=recent_posts)

@app.route('/admin/bookings')
def admin_bookings():
    """Manage booking requests"""
    if not session.get('admin_logged_in'):
        return redirect(url_for('admin_login'))
    
    conn = get_db_connection()
    bookings = conn.execute('''
        SELECT * FROM bookings ORDER BY timestamp DESC
    ''').fetchall()
    conn.close()
    
    return render_template('admin_bookings.html', bookings=bookings)

@app.route('/admin/update_booking_status', methods=['POST'])
def update_booking_status():
    """Update booking status"""
    if not session.get('admin_logged_in'):
        return redirect(url_for('admin_login'))
    
    booking_id = request.form.get('booking_id')
    new_status = request.form.get('status')
    
    conn = get_db_connection()
    conn.execute('''
        UPDATE bookings SET status = ? WHERE id = ?
    ''', (new_status, booking_id))
    conn.commit()
    conn.close()
    
    flash('Booking status updated successfully!', 'success')
    return redirect(url_for('admin_bookings'))

@app.route('/admin/forum')
def admin_forum():
    """Moderate forum posts"""
    if not session.get('admin_logged_in'):
        return redirect(url_for('admin_login'))
    
    conn = get_db_connection()
    posts = conn.execute('''
        SELECT * FROM forum ORDER BY timestamp DESC
    ''').fetchall()
    conn.close()
    
    return render_template('admin_forum.html', posts=posts)

@app.route('/admin/delete_post', methods=['POST'])
def delete_post():
    """Delete forum post"""
    if not session.get('admin_logged_in'):
        return redirect(url_for('admin_login'))
    
    post_id = request.form.get('post_id')
    
    conn = get_db_connection()
    # Delete post and its replies
    conn.execute('DELETE FROM forum WHERE id = ? OR parent_id = ?', (post_id, post_id))
    conn.commit()
    conn.close()
    
    flash('Post deleted successfully!', 'success')
    return redirect(url_for('admin_forum'))

@app.route('/admin/logout')
def admin_logout():
    """Admin logout"""
    session.pop('admin_logged_in', None)
    session.pop('admin_username', None)
    flash('Logged out successfully!', 'success')
    return redirect(url_for('admin_login'))

# Error handlers
@app.errorhandler(404)
def not_found_error(error):
    return render_template('404.html'), 404

@app.errorhandler(500)
def internal_error(error):
    return render_template('500.html'), 500

if __name__ == '__main__':
    app.run(debug=True)