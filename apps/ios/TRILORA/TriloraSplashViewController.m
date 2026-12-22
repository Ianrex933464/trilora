#import "TriloraViewControllers.h"
#import "TriloraConfig.h"

@implementation TriloraSplashViewController

- (void)loadView {
    UIView *root = [[UIView alloc] initWithFrame:[[UIScreen mainScreen] bounds]];
    root.backgroundColor = TRGreen();
    self.view = root;
}

- (void)viewDidLoad {
    [super viewDidLoad];
    CGFloat w = self.view.bounds.size.width;
    CGFloat h = self.view.bounds.size.height;

    // Top-right "Powered by TRILORA" badge, inspired by the original splash.
    UILabel *badge = TRLabel(TR(@"Powered by TRILORA", @"Susținut de TRILORA"), TRFont(10.0f, YES), [UIColor whiteColor]);
    badge.backgroundColor = TRRGB(224, 43, 32);
    badge.textAlignment = UITextAlignmentCenter;
    badge.frame = CGRectMake(w - 132.0f, 16.0f, 118.0f, 26.0f);
    [self.view addSubview:badge];

    UILabel *logo = TRLabel(@"trilora", TRFont(54.0f, YES), [UIColor whiteColor]);
    logo.shadowColor = [UIColor colorWithWhite:0.0f alpha:0.35f];
    logo.shadowOffset = CGSizeMake(2.0f, 3.0f);
    logo.adjustsFontSizeToFitWidth = YES;
    logo.minimumFontSize = 36.0f;
    logo.textAlignment = UITextAlignmentCenter;
    logo.frame = CGRectMake(12.0f, h * 0.34f - 46.0f, w - 24.0f, 68.0f);
    [self.view addSubview:logo];

    UILabel *ro = TRLabel(@".ro", TRFont(16.0f, YES), [UIColor whiteColor]);
    ro.textAlignment = UITextAlignmentCenter;
    ro.frame = CGRectMake(0.0f, h * 0.34f + 12.0f, w, 22.0f);
    [self.view addSubview:ro];

    UILabel *tagline = TRLabel(TR(@"Video · Music · Images", @"Video · Muzică · Imagini"), TRFont(14.0f, YES), TRRGB(244, 255, 224));
    tagline.textAlignment = UITextAlignmentCenter;
    tagline.frame = CGRectMake(12.0f, h * 0.34f + 42.0f, w - 24.0f, 24.0f);
    [self.view addSubview:tagline];

    UILabel *mobile = TRLabel(TR(@"TRILORA MOBILE", @"TRILORA MOBILE"), TRFont(12.0f, YES), [UIColor whiteColor]);
    mobile.textAlignment = UITextAlignmentCenter;
    mobile.frame = CGRectMake(12.0f, h - 58.0f, w - 24.0f, 18.0f);
    [self.view addSubview:mobile];

    UILabel *developed = TRLabel(TR(@"A classic community, rebuilt for today", @"O comunitate clasică, refăcută pentru azi"), TRFont(11.0f, NO), TRRGB(230, 255, 244));
    developed.textAlignment = UITextAlignmentCenter;
    developed.frame = CGRectMake(12.0f, h - 38.0f, w - 24.0f, 18.0f);
    [self.view addSubview:developed];

    [self performSelector:@selector(openMain) withObject:nil afterDelay:1.2];
}

- (void)openMain {
    UINavigationController *nav = self.navigationController;
    if (!nav) return;
    TriloraMainViewController *main = [[TriloraMainViewController alloc] init];
    [nav setViewControllers:[NSArray arrayWithObject:main] animated:YES];
}

- (BOOL)shouldAutorotateToInterfaceOrientation:(UIInterfaceOrientation)orientation {
    return orientation == UIInterfaceOrientationPortrait;
}

@end
