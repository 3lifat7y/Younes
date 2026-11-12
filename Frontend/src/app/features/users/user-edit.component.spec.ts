import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { UserEditComponent } from './user-edit.component';
import { UsersService } from '../../core/services/users.service';
import { ToastService } from '../../core/services/toast.service';
import { UserSummaryDto } from '../../core/models/users.models';

describe('UserEditComponent', () => {
  let component: UserEditComponent;
  let fixture: ComponentFixture<UserEditComponent>;
  let usersServiceSpy: jasmine.SpyObj<UsersService>;
  let toastSpy: jasmine.SpyObj<ToastService>;
  let router: Router;

  const mockUser: UserSummaryDto = {
    id: 5,
    fullName: 'يوسف جمال',
    phoneNumber: '01099887766',
    role: 'User',
    isActive: true,
    assignedSections: ['Sales', 'Products'],
    createdAtUtc: '2026-11-01T10:00:00Z'
  };

  beforeEach(async () => {
    usersServiceSpy = jasmine.createSpyObj('UsersService', ['getUserById', 'updateUser']);
    usersServiceSpy.getUserById.and.returnValue(of(mockUser));

    toastSpy = jasmine.createSpyObj('ToastService', ['showSuccess', 'showError', 'success', 'error']);

    await TestBed.configureTestingModule({
      imports: [UserEditComponent],
      providers: [
        provideRouter([]),
        { provide: UsersService, useValue: usersServiceSpy },
        { provide: ToastService, useValue: toastSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'id' ? '5' : null)
              }
            }
          }
        }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate');

    fixture = TestBed.createComponent(UserEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component and load existing user data by route param id', () => {
    expect(component).toBeTruthy();
    expect(usersServiceSpy.getUserById).toHaveBeenCalledWith(5);
    expect(component.userId).toBe(5);
    expect(component.user()?.fullName).toBe('يوسف جمال');
    expect(component.form.get('fullName')?.value).toBe('يوسف جمال');
    expect(component.form.get('phoneNumber')?.value).toBe('01099887766');
  });

  it('should validate full name and phone number on edit', () => {
    const nameCtrl = component.form.get('fullName');
    const phoneCtrl = component.form.get('phoneNumber');

    nameCtrl?.setValue('');
    expect(nameCtrl?.invalid).toBeTrue();

    phoneCtrl?.setValue('not-valid-phone');
    expect(phoneCtrl?.invalid).toBeTrue();

    nameCtrl?.setValue('يوسف جمال محمود');
    phoneCtrl?.setValue('01122334455');
    expect(component.form.valid).toBeTrue();
  });

  it('should submit updated data and navigate to /settings/users on success', () => {
    usersServiceSpy.updateUser.and.returnValue(of({
      ...mockUser,
      fullName: 'يوسف جمال محمود',
      phoneNumber: '01122334455'
    }));

    component.form.patchValue({
      fullName: 'يوسف جمال محمود',
      phoneNumber: '01122334455'
    });

    component.onSubmit();

    expect(usersServiceSpy.updateUser).toHaveBeenCalledWith(5, {
      fullName: 'يوسف جمال محمود',
      phoneNumber: '01122334455'
    });
    expect(toastSpy.showSuccess).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/settings/users']);
  });

  it('should display error when updateUser fails', () => {
    usersServiceSpy.updateUser.and.returnValue(throwError(() => ({
      error: { detail: 'رقم الهاتف مستخدم بالفعل لمستخدم آخر' }
    })));

    component.form.patchValue({
      fullName: 'يوسف جمال محمود',
      phoneNumber: '01122334455'
    });

    component.onSubmit();

    expect(component.errorMessage()).toBe('رقم الهاتف مستخدم بالفعل لمستخدم آخر');
    expect(component.isSubmitting()).toBeFalse();
  });
});
