import requests
import sys
import json
from datetime import datetime

class ReaderDebateAPITester:
    def __init__(self, base_url="https://readerdebate.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"Response: {response.json()}")
                except:
                    print(f"Response text: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_login(self):
        """Test login with demo credentials"""
        success, response = self.run_test(
            "Login with demo credentials",
            "POST", 
            "auth/login",
            200,
            data={"email": "demo@reader.com", "password": "password123"}
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response.get('user', {}).get('id')
            print(f"Logged in successfully. User ID: {self.user_id}")
            return True
        return False

    def test_register(self):
        """Test new user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        test_user = {
            "name": f"Test User {timestamp}",
            "email": f"test{timestamp}@reader.com", 
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "Register new user",
            "POST",
            "auth/register", 
            200,
            data=test_user
        )
        return success and 'access_token' in response

    def test_get_user_profile(self):
        """Test getting current user profile"""
        success, response = self.run_test(
            "Get user profile",
            "GET",
            "users/me",
            200
        )
        return success and 'id' in response

    def test_get_genres(self):
        """Test getting available genres"""
        success, response = self.run_test(
            "Get genres",
            "GET", 
            "genres",
            200
        )
        if success:
            expected_genres = ["Philosophy", "Fiction", "Psychology", "Law"]
            genres = response.get('genres', [])
            if set(genres) == set(expected_genres):
                print(f"Genres match expected: {genres}")
                return True
            else:
                print(f"Expected genres {expected_genres}, got {genres}")
        return False

    def test_get_books(self):
        """Test getting books list"""
        success, response = self.run_test(
            "Get books list", 
            "GET",
            "books",
            200
        )
        if success:
            print(f"Found {len(response)} books")
            return True
        return False

    def test_get_books_by_genre(self):
        """Test getting books filtered by genre"""
        success, response = self.run_test(
            "Get Philosophy books",
            "GET",
            "books?genre=Philosophy", 
            200
        )
        if success:
            philosophy_books = [book for book in response if book.get('genre') == 'Philosophy']
            print(f"Found {len(philosophy_books)} Philosophy books")
            return len(philosophy_books) > 0
        return False

    def test_create_book(self):
        """Test creating a new book (requires AI generation)"""
        print("⚠️  This test creates a book with AI generation - may take 10-15 seconds")
        
        book_data = {
            "title": "Test Book for API", 
            "author": "Test Author",
            "genre": "Philosophy"
        }
        
        success, response = self.run_test(
            "Create book with AI generation",
            "POST",
            "books",
            200,
            data=book_data
        )
        if success:
            self.test_book_id = response.get('id')
            print(f"Created book ID: {self.test_book_id}")
            print(f"AI Summary length: {len(response.get('ai_summary', ''))}")
            print(f"AI Questions count: {len(response.get('ai_questions', []))}")
            return True
        return False

    def test_get_book_details(self):
        """Test getting book details"""
        if not hasattr(self, 'test_book_id'):
            print("❌ No book ID available from previous test")
            return False
            
        success, response = self.run_test(
            "Get book details",
            "GET", 
            f"books/{self.test_book_id}",
            200
        )
        if success:
            required_fields = ['id', 'title', 'author', 'genre', 'ai_summary', 'ai_questions']
            missing_fields = [field for field in required_fields if field not in response]
            if not missing_fields:
                print("Book has all required fields")
                return True
            else:
                print(f"Missing fields: {missing_fields}")
        return False

    def test_create_post(self):
        """Test creating a post on a book"""
        if not hasattr(self, 'test_book_id'):
            print("❌ No book ID available from previous test")
            return False
            
        post_data = {"content": "This is a test discussion post about the book."}
        
        success, response = self.run_test(
            "Create post on book",
            "POST",
            f"books/{self.test_book_id}/posts", 
            200,
            data=post_data
        )
        if success:
            self.test_post_id = response.get('id')
            print(f"Created post ID: {self.test_post_id}")
            return True
        return False

    def test_get_book_posts(self):
        """Test getting posts for a book"""
        if not hasattr(self, 'test_book_id'):
            print("❌ No book ID available from previous test")
            return False
            
        success, response = self.run_test(
            "Get book posts",
            "GET",
            f"books/{self.test_book_id}/posts",
            200
        )
        if success:
            print(f"Found {len(response)} posts for book")
            return True
        return False

    def test_vote_on_post(self):
        """Test upvoting a post"""
        if not hasattr(self, 'test_post_id'):
            print("❌ No post ID available from previous test")
            return False
            
        success, response = self.run_test(
            "Upvote post",
            "POST",
            f"posts/{self.test_post_id}/vote",
            200, 
            data={"value": 1}
        )
        if success:
            print(f"Vote registered - Score: {response.get('vote_score', 'N/A')}")
            return True
        return False

    def test_edit_post(self):
        """Test editing a post"""
        if not hasattr(self, 'test_post_id'):
            print("❌ No post ID available from previous test")
            return False
            
        updated_content = {"content": "This is the updated test discussion post."}
        
        success, response = self.run_test(
            "Edit post", 
            "PATCH",
            f"posts/{self.test_post_id}",
            200,
            data=updated_content
        )
        if success:
            print(f"Post updated successfully")
            return True
        return False

    def test_get_feed(self):
        """Test getting the feed"""
        success, response = self.run_test(
            "Get feed",
            "GET",
            "feed", 
            200
        )
        if success:
            print(f"Feed contains {len(response)} posts")
            return True
        return False

    def test_get_feed_by_genre(self):
        """Test getting filtered feed"""
        success, response = self.run_test(
            "Get Philosophy feed",
            "GET", 
            "feed?genre=Philosophy",
            200
        )
        if success:
            philosophy_posts = [post for post in response if post.get('book_genre') == 'Philosophy']
            print(f"Philosophy feed contains {len(philosophy_posts)} posts")
            return True
        return False

    def test_get_user_posts(self):
        """Test getting user's posts"""
        success, response = self.run_test(
            "Get user posts",
            "GET",
            "users/me/posts", 
            200
        )
        if success:
            print(f"User has {len(response)} posts")
            return True
        return False

def main():
    print("🚀 Starting ReaderDebate API Test Suite")
    print("=" * 50)
    
    tester = ReaderDebateAPITester()

    # Authentication tests
    if not tester.test_login():
        print("❌ Login failed - stopping tests")
        return 1

    tester.test_register()
    tester.test_get_user_profile() 

    # Genre and book tests
    tester.test_get_genres()
    tester.test_get_books()
    tester.test_get_books_by_genre()

    # Book creation (AI generation test)
    tester.test_create_book()
    tester.test_get_book_details()

    # Post and interaction tests
    tester.test_create_post()
    tester.test_get_book_posts()
    tester.test_vote_on_post()
    tester.test_edit_post()

    # Feed tests
    tester.test_get_feed()
    tester.test_get_feed_by_genre()
    tester.test_get_user_posts()

    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())