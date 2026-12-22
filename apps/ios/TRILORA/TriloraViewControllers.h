#import <UIKit/UIKit.h>

@interface TriloraSplashViewController : UIViewController
@end

@interface TriloraMainViewController : UIViewController <UIAlertViewDelegate, UIActionSheetDelegate>
@end

@interface TriloraAuthViewController : UIViewController <UIAlertViewDelegate>
@end

@interface TriloraMediaDetailViewController : UIViewController
- (id)initWithMediaId:(NSString *)mediaId;
@end

@interface TriloraUploadViewController : UIViewController <UIImagePickerControllerDelegate, UINavigationControllerDelegate>
@end

@interface TriloraInfoViewController : UIViewController <UIAlertViewDelegate>
- (id)initWithPage:(NSString *)page;
@end

@interface TriloraFeedCell : UITableViewCell
- (void)configureWithMedia:(NSDictionary *)media width:(CGFloat)width;
@end
